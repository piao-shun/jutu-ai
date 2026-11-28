import { describe, it, expect } from 'vitest';
import { splitIntoUnits, compressMessages } from '../contextCompress.js';
import { estimateMessagesTokens, CONTEXT_LIMIT_TOKENS } from '../tokenBudget.js';

const ERROR_MARKER = 'TOOL_ERROR_MARKER_ECONNREFUSED';
const ERROR_TEXT = `${ERROR_MARKER} `.repeat(20).trim();

// 构造一个超过 CONTEXT_LIMIT_TOKENS 的多轮工具交互消息数组。
// 10 轮交互，每轮 tool 回填 20000 个 'x'（≈5000 tokens/轮），总量远超 32000。
// 第 6 个交互轮的 tool 回填换成含 error 的 JSON（验证错误信息不被压缩）。
function makeHugeMessages() {
  const messages = [
    { role: 'system', content: '你是科创助手，帮助大学生打磨申报书。' },
    { role: 'user', content: '请帮我找一个关于人工智能的选题，我对深度学习方向感兴趣。' },
  ];
  for (let i = 0; i < 10; i++) {
    messages.push({
      role: 'assistant',
      content: null,
      tool_calls: [{
        id: `tc${i}`,
        type: 'function',
        function: { name: 'search_topics', arguments: `{"query":"AI${i}"}` },
      }],
    });
    const content = i === 5
      ? JSON.stringify({ error: ERROR_TEXT, data: 'x'.repeat(2000) })
      : 'x'.repeat(20000);
    messages.push({ role: 'tool', tool_call_id: `tc${i}`, content });
  }
  return messages;
}

describe('splitIntoUnits 按轮划分', () => {
  it('assistant(tool_calls)+2 条 tool → 合并为 1 个单元，不可拆', () => {
    const messages = [
      { role: 'user', content: '问题' },
      {
        role: 'assistant',
        content: null,
        tool_calls: [
          { id: 'tc1', type: 'function', function: { name: 'a', arguments: '{}' } },
          { id: 'tc2', type: 'function', function: { name: 'b', arguments: '{}' } },
        ],
      },
      { role: 'tool', tool_call_id: 'tc1', content: '结果1' },
      { role: 'tool', tool_call_id: 'tc2', content: '结果2' },
    ];

    const units = splitIntoUnits(messages);

    expect(units).toHaveLength(2);
    expect(units[0]).toHaveLength(1);
    expect(units[1]).toHaveLength(3);
    expect(units[1][0].role).toBe('assistant');
    expect(units[1].filter((m) => m.role === 'tool')).toHaveLength(2);
  });

  it('system 消息各自成一个单元，纯文本 assistant/user 各自成一个单元', () => {
    const messages = [
      { role: 'system', content: 'sys' },
      { role: 'user', content: 'u1' },
      { role: 'assistant', content: 'a1' },
      { role: 'user', content: 'u2' },
    ];
    const units = splitIntoUnits(messages);
    expect(units).toHaveLength(4);
    expect(units.every((u) => u.length === 1)).toBe(true);
  });
});

describe('compressMessages 压缩行为', () => {
  it('压缩后：每条 tool 消息前面都有带 tool_calls 的 assistant 且 id 对应（无孤儿，铁律）', () => {
    const compressed = compressMessages(makeHugeMessages());

    for (let i = 0; i < compressed.length; i++) {
      const msg = compressed[i];
      if (msg.role === 'tool') {
        const prev = compressed[i - 1];
        expect(prev?.role).toBe('assistant');
        expect(Array.isArray(prev.tool_calls)).toBe(true);
        expect(prev.tool_calls.some((tc) => tc.id === msg.tool_call_id)).toBe(true);
      }
    }
  });

  it('压缩后 token 数明显下降（after < before）', () => {
    const original = makeHugeMessages();
    const before = estimateMessagesTokens(original);
    expect(before).toBeGreaterThanOrEqual(CONTEXT_LIMIT_TOKENS);

    const compressed = compressMessages(original);
    const after = estimateMessagesTokens(compressed);

    expect(after).toBeLessThan(before);
    expect(after).toBeGreaterThan(0);
  });

  it('第一条 system 与第一条 user 被保留', () => {
    const original = makeHugeMessages();
    const compressed = compressMessages(original);

    expect(compressed[0]).toEqual(original[0]);
    const keptUser = compressed.find((m) => m.role === 'user' && m.content === original[1].content);
    expect(keptUser).toEqual(original[1]);
  });

  it('最后 2 个单元原样保留（keepRecentUnits）', () => {
    const original = makeHugeMessages();
    const compressed = compressMessages(original);

    const lastAssistant = original[original.length - 2];
    const lastTool = original[original.length - 1];
    expect(compressed).toContainEqual(lastAssistant);
    expect(compressed).toContainEqual(lastTool);
  });

  it('tool 内容里的 error 字段在压缩后仍完整存在', () => {
    const compressed = compressMessages(makeHugeMessages());

    const summary = compressed.find((m) => m.role === 'system' && m.content.includes('[历史摘要]'));
    expect(summary).toBeDefined();
    expect(summary.content).toContain(ERROR_TEXT);
  });

  it('未超阈值时 compressMessages 不改变任何东西（返回原数组）', () => {
    const short = [
      { role: 'system', content: 'sys' },
      { role: 'user', content: '你好' },
      { role: 'assistant', content: '回答' },
    ];
    expect(estimateMessagesTokens(short)).toBeLessThan(CONTEXT_LIMIT_TOKENS);
    expect(compressMessages(short)).toBe(short);
  });

  it('摘要开头写明被压缩的单元数，且超限输入才触发压缩', () => {
    const compressed = compressMessages(makeHugeMessages());

    const summary = compressed.find((m) => m.role === 'system' && m.content.includes('[历史摘要]'));
    expect(summary).toBeDefined();
    expect(summary.content).toMatch(/已省略 \d+ 轮交互/);
    expect(summary.content).toContain('调用了 search_topics');
    expect(summary.content).toContain('工具结果（前 300 字）');
  });
});