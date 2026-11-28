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

import { runAgent } from '../agent.js';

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
    callLLMMock.mockResolvedValue({
      content: '',
      tool_calls: [{ id: 'tc1', function: { name: 'search_topics', arguments: '{}' } }],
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