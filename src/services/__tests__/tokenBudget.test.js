import { describe, it, expect } from 'vitest';
import {
  CONTEXT_LIMIT_TOKENS,
  CONTEXT_WARN_TOKENS,
  estimateTokens,
  estimateMessageTokens,
  estimateMessagesTokens,
} from '../tokenBudget.js';

describe('estimateTokens 基础估算', () => {
  it('纯中文 4 个字 → 4', () => {
    expect(estimateTokens('深度学习')).toBe(4);
  });

  it('纯英文 8 个字符 → 2', () => {
    expect(estimateTokens('abcdefgh')).toBe(2);
  });

  it('空串 / null / undefined → 0', () => {
    expect(estimateTokens('')).toBe(0);
    expect(estimateTokens(null)).toBe(0);
    expect(estimateTokens(undefined)).toBe(0);
  });

  it('混合文本：CJK 逐字计数，其余按 4 字符向上取整', () => {
    expect(estimateTokens('深度abcde学习')).toBe(6);
  });
});

describe('estimateMessageTokens / estimateMessagesTokens', () => {
  it('一条消息含中文内容 → 内容 token + 4 结构开销', () => {
    expect(estimateMessageTokens({ role: 'user', content: '你好世界' })).toBe(8);
    expect(estimateMessageTokens({ role: 'user', content: null })).toBe(4);
  });

  it('带 tool_calls 的消息 → arguments 被计入', () => {
    const message = {
      role: 'assistant',
      content: null,
      tool_calls: [
        { id: 't1', function: { name: 'search_topics', arguments: '{"query":"人工智能"}' } },
      ],
    };
    const argsTokens = estimateTokens('{"query":"人工智能"}');
    expect(estimateMessageTokens(message)).toBe(4 + argsTokens);
    expect(estimateMessageTokens(message)).toBeGreaterThan(4);
  });

  it('messages 数组逐条求和；空数组 / 非数组 → 0', () => {
    const messages = [
      { role: 'user', content: '你好' },
      { role: 'assistant', content: null, tool_calls: [{ function: { arguments: '{}' } }] },
    ];
    expect(estimateMessagesTokens(messages)).toBe(
      estimateMessageTokens(messages[0]) + estimateMessageTokens(messages[1])
    );
    expect(estimateMessagesTokens([])).toBe(0);
    expect(estimateMessagesTokens(null)).toBe(0);
  });
});

describe('阈值常量', () => {
  it('常量关系：WARN < LIMIT，且都是数字', () => {
    expect(typeof CONTEXT_WARN_TOKENS).toBe('number');
    expect(typeof CONTEXT_LIMIT_TOKENS).toBe('number');
    expect(CONTEXT_WARN_TOKENS).toBeLessThan(CONTEXT_LIMIT_TOKENS);
    expect(CONTEXT_WARN_TOKENS).toBe(24000);
    expect(CONTEXT_LIMIT_TOKENS).toBe(32000);
  });
});