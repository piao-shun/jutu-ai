import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../config/ai.js', () => ({
  getConfig: vi.fn(() => ({ apiKey: '', systemPrompt: 'test' })),
  hasApiKey: vi.fn(() => false),
}));

vi.mock('../llm.js', () => ({
  callLLM: vi.fn(),
}));

import { scoreDefenseAnswer } from '../defenseReview.js';
import { scoringDimensions } from '../../data/defenseQuestions.js';
import { hasApiKey } from '../../config/ai.js';
import { callLLM } from '../llm.js';

const QUESTION = { q: '请介绍你的项目创新点', hints: [] };
const ANSWER = '本项目采用首先其次的结构化方案，通过深度学习实现自动化处理，准确率达95%，例如在测试集上验证了效果，相比现有方案有创新性的改进。';

describe('defenseReview 答辩评分', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('无 API Key 时退回规则评分并标注 mode=rule', async () => {
    const result = await scoreDefenseAnswer(ANSWER, QUESTION);
    expect(result.mode).toBe('rule');
    expect(result).toHaveProperty('scores');
    expect(result).toHaveProperty('total');
    expect(result).toHaveProperty('suggestions');
    expect(result).toHaveProperty('level');
  });

  it('规则评分结构完整：四个维度分数均为 0-100', async () => {
    const result = await scoreDefenseAnswer(ANSWER, QUESTION);
    for (const dim of scoringDimensions) {
      const v = result.scores[dim.key];
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
      expect(Number.isFinite(v)).toBe(true);
    }
  });

  it('总分加权计算正确（与维度权重一致）', async () => {
    const result = await scoreDefenseAnswer(ANSWER, QUESTION);
    const expected = Math.round(
      scoringDimensions.reduce((sum, d) => sum + result.scores[d.key] * d.weight, 0)
    );
    expect(result.total).toBe(expected);
  });

  it('level 与 total 匹配（≥80优秀/≥60良好/否则需改进）', async () => {
    const result = await scoreDefenseAnswer(ANSWER, QUESTION);
    const expectedLevel = result.total >= 80 ? '优秀' : result.total >= 60 ? '良好' : '需改进';
    expect(result.level).toBe(expectedLevel);
  });

  it('suggestions 非空数组', async () => {
    const result = await scoreDefenseAnswer(ANSWER, QUESTION);
    expect(Array.isArray(result.suggestions)).toBe(true);
    expect(result.suggestions.length).toBeGreaterThan(0);
  });

  it('空回答场景规则评分正常（不抛异常）', async () => {
    const result = await scoreDefenseAnswer('好', QUESTION);
    expect(result.mode).toBe('rule');
    expect(result.total).toBeGreaterThanOrEqual(0);
  });

  it('LLM 超时/异常时降级规则评分并标 degraded=true', async () => {
    vi.mocked(hasApiKey).mockReturnValue(true);
    vi.mocked(callLLM).mockRejectedValue(new Error('模型请求超时（60000ms）'));
    const result = await scoreDefenseAnswer(ANSWER, QUESTION);
    expect(result.mode).toBe('rule');
    expect(result.degraded).toBe(true);
    expect(result.llmError).toBe('LLM 评分超时');
  });
});