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