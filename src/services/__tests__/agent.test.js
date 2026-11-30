import { describe, it, expect, vi, beforeEach } from 'vitest';

const { callLLMMock, executeToolMock } = vi.hoisted(() => ({
  callLLMMock: vi.fn(),
  executeToolMock: vi.fn(),
}));

vi.mock('../llm.js', () => ({
  callLLM: callLLMMock,
  buildSystemPrompt: vi.fn(() => 'test system prompt'),
}));

vi.mock('../rag.js', () => ({
  buildContext: vi.fn(() => 'test rag context'),
  retrieve: vi.fn(() => []),
  formatSources: vi.fn(() => []),
}));

vi.mock('../tools.js', () => ({
  TOOL_DEFINITIONS: [],
  executeTool: executeToolMock,
}));

import { runAgent, stableStringify, toolCallFingerprint } from '../agent.js';

describe('runAgent 工具循环', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('无工具调用时直接返回答案', async () => {
    callLLMMock.mockResolvedValue({ content: '这是最终答案', tool_calls: null });

    const result = await runAgent({ query: '测试问题', chatHistory: [], userProfile: null });

    expect(result.content).toBe('这是最终答案');
    expect(result.toolsUsed).toEqual([]);
    expect(result.iterations).toBe(1);
  });

  it('执行工具后返回答案', async () => {
    callLLMMock
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc1', function: { name: 'search_topics', arguments: '{"keyword":"AI"}' } }],
      })
      .mockResolvedValueOnce({ content: '根据检索结果推荐选题', tool_calls: null });

    executeToolMock.mockResolvedValue({ topics: [] });

    const result = await runAgent({ query: '推荐选题', chatHistory: [], userProfile: null });

    expect(result.toolsUsed).toContain('search_topics');
    expect(executeToolMock).toHaveBeenCalledWith('search_topics', { keyword: 'AI' });
  });

  it('达到最大迭代次数返回降级答案', async () => {
    callLLMMock.mockImplementation(async ({ messages }) => {
      const round = messages.filter((m) => m.role === 'tool').length + 1;
      return {
        content: '',
        tool_calls: [{ id: `tc${round}`, function: { name: 'search_topics', arguments: `{"page":${round}}` } }],
      };
    });
    executeToolMock.mockResolvedValue({ result: 'data' });

    const result = await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(result.iterations).toBe(6);
    expect(result.content).toContain('抱歉');
  });

  it('onStep 回调被调用', async () => {
    callLLMMock.mockResolvedValue({ content: '答案', tool_calls: null });
    const onStep = vi.fn();

    await runAgent({ query: '测试', chatHistory: [], userProfile: null, onStep });

    expect(onStep).toHaveBeenCalled();
  });

  it('chatHistory 截取最近10条', async () => {
    callLLMMock.mockResolvedValue({ content: '答案', tool_calls: null });
    const longHistory = Array.from({ length: 20 }, (_, i) => ({
      role: 'user',
      content: `历史${i}`,
    }));

    await runAgent({ query: '测试', chatHistory: longHistory, userProfile: null });

    const callArgs = callLLMMock.mock.calls[0][0];
    expect(callArgs.messages).toHaveLength(12);
  });

  it('工具参数 JSON 解析失败时不硬调工具，把错误回填给模型', async () => {
    callLLMMock
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc1', function: { name: 'search_topics', arguments: 'invalid json' } }],
      })
      .mockResolvedValueOnce({ content: '答案', tool_calls: null });

    executeToolMock.mockResolvedValue({});

    await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(executeToolMock).not.toHaveBeenCalled();

    const secondCallMessages = callLLMMock.mock.calls[1][0].messages;
    const toolMsg = secondCallMessages.find((m) => m.role === 'tool');
    expect(toolMsg.content).toContain('参数不合法');
  });

  it('工具抛错时不炸掉循环，回填错误后模型继续回答', async () => {
    callLLMMock
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc1', function: { name: 'search_topics', arguments: '{"query":"x"}' } }],
      })
      .mockResolvedValueOnce({ content: '换个办法回答你', tool_calls: null });

    executeToolMock.mockRejectedValue(new Error('网络超时'));

    const result = await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(result.content).toBe('换个办法回答你');

    const secondCallMessages = callLLMMock.mock.calls[1][0].messages;
    const toolMsg = secondCallMessages.find((m) => m.role === 'tool');
    expect(toolMsg.content).toContain('执行失败');
  });
});

describe('reflectOnAnswer 反思逻辑', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('短答案返回 low quality', async () => {
    callLLMMock.mockResolvedValue({ content: '短', tool_calls: null });

    const result = await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(result.reflection.quality).toBe('low');
  });

  it('中等长度答案无工具返回 medium quality', async () => {
    callLLMMock.mockResolvedValue({ content: '关于测试问题的回答，这个问题需要比较长的分析。根据测试结果，问题比较复杂，需要从多个角度来回答测试相关的内容。', tool_calls: null });

    const result = await runAgent({ query: '测试问题比较长', chatHistory: [], userProfile: null });

    expect(result.reflection.quality).toBe('medium');
  });

  it('长答案有工具返回 good quality', async () => {
    const longAnswer = '根据检索结果，我为你推荐以下选题方向：人工智能在医疗影像中的应用、区块链技术在供应链中的创新实践、以及基于物联网的智能家居系统设计。这些方向都具有良好的创新性和可行性。';
    callLLMMock
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc1', function: { name: 'search_topics', arguments: '{}' } }],
      })
      .mockResolvedValueOnce({ content: longAnswer, tool_calls: null });

    executeToolMock.mockResolvedValue({ topics: [{ id: 1 }] });

    const result = await runAgent({ query: '推荐选题方向', chatHistory: [], userProfile: null });

    expect(result.reflection.quality).toBe('good');
    expect(result.reflection.hasToolData).toBe(true);
  });
});
describe('重复工具调用检测', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('同名同参连续两轮：第 2 轮不执行工具，回填内容含"重复调用"', async () => {
    callLLMMock
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc1', function: { name: 'search_topics', arguments: '{"query":"AI"}' } }],
      })
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc2', function: { name: 'search_topics', arguments: '{"query":"AI"}' } }],
      })
      .mockResolvedValueOnce({ content: '基于已有信息回答', tool_calls: null });

    executeToolMock.mockResolvedValue({ topics: [] });

    const result = await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(executeToolMock).toHaveBeenCalledTimes(1);
    expect(result.content).toBe('基于已有信息回答');
    const toolMessages = callLLMMock.mock.calls[2][0].messages.filter((m) => m.role === 'tool');
    expect(toolMessages).toHaveLength(2);
    expect(toolMessages[1].content).toContain('重复调用');
    expect(JSON.parse(toolMessages[1].content).error).toContain('重复调用');
  });

  it('参数 key 顺序不同但内容相同：仍判定为重复（验证 stableStringify）', async () => {
    callLLMMock
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc1', function: { name: 'search_topics', arguments: '{"query":"AI","major":"计算机"}' } }],
      })
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc2', function: { name: 'search_topics', arguments: '{"major":"计算机","query":"AI"}' } }],
      })
      .mockResolvedValueOnce({ content: '直接回答', tool_calls: null });

    executeToolMock.mockResolvedValue({ topics: [] });

    const result = await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(executeToolMock).toHaveBeenCalledTimes(1);
    const toolMessages = callLLMMock.mock.calls[2][0].messages.filter((m) => m.role === 'tool');
    expect(toolMessages[1].content).toContain('重复调用');
  });

  it('同一指纹累计 3 次：循环提前结束，返回内容含"检测到重复调用"', async () => {
    const dupCall = () => ({
      content: '',
      tool_calls: [{ id: 'dup', function: { name: 'search_topics', arguments: '{"query":"x"}' } }],
    });
    callLLMMock
      .mockResolvedValueOnce(dupCall())
      .mockResolvedValueOnce(dupCall())
      .mockResolvedValueOnce(dupCall())
      .mockResolvedValue({ content: '不应该走到这里', tool_calls: null });

    executeToolMock.mockResolvedValue({ topics: [] });

    const result = await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(result.content).toContain('检测到重复调用');
    expect(result.iterations).toBe(3);
    expect(executeToolMock).toHaveBeenCalledTimes(1);
    expect(callLLMMock).toHaveBeenCalledTimes(3);
  });

  it('反向：两轮调用不同工具均正常执行，不误杀', async () => {
    callLLMMock
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc1', function: { name: 'search_topics', arguments: '{"query":"AI"}' } }],
      })
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc2', function: { name: 'search_literature', arguments: '{"query":"AI"}' } }],
      })
      .mockResolvedValueOnce({ content: '两个工具都用上了', tool_calls: null });

    executeToolMock.mockResolvedValue({ data: 1 });

    const result = await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(executeToolMock).toHaveBeenCalledTimes(2);
    expect(result.toolsUsed).toEqual(['search_topics', 'search_literature']);
    expect(result.content).toBe('两个工具都用上了');
  });

  it('同一工具连续三次不同非法参数：不触发重复中断，每次回填"参数不合法"', async () => {
    const badArgs = ['{"page":', 'abc', '[1,2]'];
    callLLMMock
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 't1', function: { name: 'search_topics', arguments: badArgs[0] } }],
      })
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 't2', function: { name: 'search_topics', arguments: badArgs[1] } }],
      })
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 't3', function: { name: 'search_topics', arguments: badArgs[2] } }],
      })
      .mockResolvedValueOnce({ content: '最终回答', tool_calls: null });

    executeToolMock.mockResolvedValue({ topics: [] });

    const result = await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(result.content).toBe('最终回答');
    expect(result.content).not.toContain('检测到重复调用');
    expect(executeToolMock).not.toHaveBeenCalled();

    const toolMessages = callLLMMock.mock.calls[3][0].messages.filter((m) => m.role === 'tool');
    expect(toolMessages).toHaveLength(3);
    toolMessages.forEach((m) => expect(m.content).toContain('参数不合法'));
  });
});

describe('stableStringify 与工具调用指纹', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('key 顺序不同、嵌套结构相同 → 指纹相同', () => {
    expect(stableStringify({ a: 1, b: 2 })).toBe(stableStringify({ b: 2, a: 1 }));
    expect(stableStringify({ a: 1, b: [1, { c: 2, d: 3 }] })).toBe(
      stableStringify({ b: [1, { d: 3, c: 2 }], a: 1 })
    );
    expect(toolCallFingerprint('t', { a: 1, b: 2 })).toBe(toolCallFingerprint('t', { b: 2, a: 1 }));
  });

  it('参数不同或工具不同 → 指纹不同', () => {
    expect(toolCallFingerprint('t', { a: 1 })).not.toBe(toolCallFingerprint('t', { a: 2 }));
    expect(toolCallFingerprint('t1', { a: 1 })).not.toBe(toolCallFingerprint('t2', { a: 1 }));
    expect(stableStringify(null)).toBe('null');
    expect(stableStringify(undefined)).toBe('null');
  });
});

describe('runAgent shouldFallback 穿透（P0 修复 3）', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('callLLM 抛 shouldFallback 错误时 runAgent 直接 throw，不降级吞成"网络异常"', async () => {
    callLLMMock.mockRejectedValue(Object.assign(new Error('余额不足'), { shouldFallback: true }));

    await expect(runAgent({ query: '测试问题', chatHistory: [], userProfile: null })).rejects.toThrow('余额不足');
  });
});
describe('runAgent 模型请求失败降级', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('callLLM 重试耗尽抛错时：返回降级文案，不抛异常', async () => {
    callLLMMock.mockRejectedValue(new Error('模型请求超时（60000ms）'));

    const result = await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(result.content).toBe('模型暂时没有响应（超时或网络异常），请稍后重试。');
    expect(result.toolsUsed).toEqual([]);
    expect(result.iterations).toBe(1);
  });
});
describe('runAgent summarizing 补丁（P0 体检尾巴）', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('__emitted 错误原样抛出：不降级吞成"整理失败"（半截+全文重复禁令）', async () => {
    // 三次 callLLM：①工具调用轮 → ②主循环返回空内容 → ③summarizing 抛出带 __emitted 的错误
    // （summarizing 是流式，中途失败时 UI 已有半截内容，降级会"半截+全文"重复）
    callLLMMock
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc1', function: { name: 'search_topics', arguments: '{"query":"AI"}' } }],
      })
      .mockResolvedValueOnce({ content: '', tool_calls: null })
      .mockRejectedValueOnce(Object.assign(new Error('回复中断（已输出 12 字）'), { __emitted: true }));

    executeToolMock.mockResolvedValue({ topics: [] });

    await expect(runAgent({ query: '测试', chatHistory: [], userProfile: null })).rejects.toThrow('回复中断');
  });
});
describe('runAgent degraded 标记', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('summarizing 未输出内容时失败：返回 degraded=true 并拼接检索结果', async () => {
    callLLMMock
      .mockResolvedValueOnce({
        content: '',
        tool_calls: [{ id: 'tc1', function: { name: 'search_topics', arguments: '{"query":"AI"}' } }],
      })
      .mockResolvedValueOnce({ content: '', tool_calls: null })
      .mockRejectedValueOnce(new Error('summary failed'));

    executeToolMock.mockResolvedValue({ topics: [{ title: 'AI 选题' }] });

    const result = await runAgent({ query: '测试', chatHistory: [], userProfile: null });

    expect(result.degraded).toBe(true);
    expect(result.content).toContain('模型整理回答失败');
  });
});