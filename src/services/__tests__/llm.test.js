import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { getConfigMock, getAccessTokenMock } = vi.hoisted(() => ({
  getConfigMock: vi.fn(),
  getAccessTokenMock: vi.fn(),
}));

vi.mock('../../config/ai.js', () => ({
  getConfig: getConfigMock,
  getAccessToken: getAccessTokenMock,
}));

import { callLLM, LLM_TIMEOUT_MS } from '../llm.js';

const TEST_CONFIG = {
  apiKey: 'test-key',
  model: 'test-model',
  baseURL: 'https://api.test',
  temperature: 0.7,
  maxTokens: 1000,
  systemPrompt: 'test',
};

function okResponse(data) {
  return {
    ok: true,
    status: 200,
    json: async () => data,
    text: async () => JSON.stringify(data),
  };
}

function abortableReject(options) {
  return new Promise((_, reject) => {
    options.signal.addEventListener('abort', () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      reject(err);
    });
  });
}

describe('callLLM 超时与重试', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    getConfigMock.mockReturnValue(TEST_CONFIG);
    getAccessTokenMock.mockReturnValue('');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('导出 LLM_TIMEOUT_MS = 60000', () => {
    expect(LLM_TIMEOUT_MS).toBe(60000);
  });

  it('网络错误重试一次：fetch 共调用 2 次后成功', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(okResponse({ choices: [{ message: { role: 'assistant', content: 'ok' } }] }));
    vi.stubGlobal('fetch', fetchMock);

    const resultPromise = callLLM({ messages: [{ role: 'user', content: 'hi' }] });
    await vi.advanceTimersByTimeAsync(500);
    const result = await resultPromise;

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.content).toBe('ok');
  });

  it('401 鉴权错误不重试：fetch 只调用 1 次', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => '{"error":{"message":"bad key"}}',
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(callLLM({ messages: [{ role: 'user', content: 'hi' }] })).rejects.toThrow('服务端模型 Key 无效，请联系站点管理员');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('两次请求都失败：向上抛出最后一次的错误', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);

    const resultPromise = callLLM({ messages: [{ role: 'user', content: 'hi' }] });
    const expectation = expect(resultPromise).rejects.toThrow('Failed to fetch');
    await vi.advanceTimersByTimeAsync(500);
    await expectation;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('超时路径：第一次超时后重试成功，计时器全部清理（clearTimeout 生效）', async () => {
    const fetchMock = vi.fn()
      .mockImplementationOnce((url, options) => abortableReject(options))
      .mockResolvedValueOnce(okResponse({ choices: [{ message: { role: 'assistant', content: 'recovered' } }] }));
    vi.stubGlobal('fetch', fetchMock);

    const resultPromise = callLLM({ messages: [{ role: 'user', content: 'hi' }], timeoutMs: 1000 });
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(500);
    const result = await resultPromise;

    expect(result.content).toBe('recovered');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('重试后仍超时：抛出明确的超时错误信息', async () => {
    const fetchMock = vi.fn().mockImplementation((url, options) => abortableReject(options));
    vi.stubGlobal('fetch', fetchMock);

    const resultPromise = callLLM({ messages: [{ role: 'user', content: 'hi' }], timeoutMs: 1000 });
    const expectation = expect(resultPromise).rejects.toThrow('模型请求超时（1000ms）');
    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(500);
    await vi.advanceTimersByTimeAsync(1000);
    await expectation;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
// ===== B1 流式中途失败处理（fix/stream-retry） =====

// mock SSE reader：按 chunks 顺序返回字节，errorAt 指定第几块后抛错；
// cancel 是 vi.fn（供"无连接泄漏"断言），read/cancel 与真实 reader 同形
function mockSseReader(chunks, errorAt = -1) {
  let i = 0;
  let closed = false;
  const cancelSpy = vi.fn(async () => {
    closed = true;
  });
  return {
    reader: {
      read: async () => {
        if (closed) return { done: true, value: undefined };
        if (i < chunks.length) {
          const v = chunks[i];
          i += 1;
          return { done: false, value: new TextEncoder().encode(v) };
        }
        if (errorAt === i) {
          throw new Error('stream broken');
        }
        return { done: true, value: undefined };
      },
      cancel: cancelSpy,
    },
    cancelSpy,
  };
}

function sseResponse(chunks, errorAt = -1) {
  const { reader, cancelSpy } = mockSseReader(chunks, errorAt);
  return {
    response: { ok: true, body: { getReader: () => reader } },
    cancelSpy,
  };
}

describe('B1 流式中途失败处理', () => {
  beforeEach(() => {
    // 与上方 describe 共用 getConfigMock：不配置会导致 callLLM 里 config 为 undefined
    getConfigMock.mockReturnValue(TEST_CONFIG);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('A. 中途断流：onToken 累计 == 前 2 块拼接（无重复），fetch 只调用 1 次（不整体重试）', async () => {
    const chunks = [
      'data: {"choices":[{"delta":{"content":"第一"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"第二"}}]}\n\n',
    ];
    const { response, cancelSpy } = sseResponse(chunks, 2); // 读完 2 块后 error
    const fetchMock = vi.fn(() => Promise.resolve(response));
    vi.stubGlobal('fetch', fetchMock);

    const tokens = [];
    await expect(
      callLLM({
        messages: [{ role: 'user', content: 'hi' }],
        stream: true,
        onToken: (t) => tokens.push(t),
      }),
    ).rejects.toThrow('回复中断（已输出 4 字），请重新发送');

    expect(tokens.join('')).toBe('第一第二'); // 无重复
    expect(fetchMock).toHaveBeenCalledTimes(1); // 已输出 → 不整体重试
    expect(cancelSpy).toHaveBeenCalled(); // 流被释放
  });

  it('B. 首块前失败（retryable）→ 自动重试一次，最终拿到完整结果', async () => {
    const failReader = {
      read: async () => {
        const e = new TypeError('Failed to fetch');
        e.retryable = true;
        throw e;
      },
      cancel: vi.fn(async () => {}),
    };
    const okStream = sseResponse([
      'data: {"choices":[{"delta":{"content":"重试成功"}}]}\n\n',
    ]).response;
    const fetchMock = vi.fn()
      .mockReturnValueOnce({ ok: true, body: { getReader: () => failReader } })
      .mockReturnValueOnce(okStream);
    vi.stubGlobal('fetch', fetchMock);

    const result = await callLLM({
      messages: [{ role: 'user', content: 'hi' }],
      stream: true,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.content).toBe('重试成功');
  });

  it('C. 错误路径会调用 reader.cancel（无连接泄漏）', async () => {
    const { response, cancelSpy } = sseResponse(['data: x\n\n'], 1);
    const fetchMock = vi.fn(() => Promise.resolve(response));
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      callLLM({ messages: [{ role: 'user', content: 'hi' }], stream: true }),
    ).rejects.toThrow();

    expect(cancelSpy).toHaveBeenCalled();
  });

  it('D. 中断错误携带 code = STREAM_INTERRUPTED，供 UI 按 code 判定', async () => {
    const { response } = sseResponse(['data: {"choices":[{"delta":{"content":"半截"}}]}\n\n'], 1);
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(response)));

    let caught;
    try {
      await callLLM({
        messages: [{ role: 'user', content: 'hi' }],
        stream: true,
        onToken: () => {},
      });
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeTruthy();
    expect(caught.code).toBe('STREAM_INTERRUPTED');
    expect(caught.__emitted).toBe(true);
  });
});