import { describe, it, expect } from 'vitest';
import { retrieve, buildContext, formatSources, getPolicyFreshness } from '../rag.js';

describe('getPolicyFreshness', () => {
  it('1年内为 fresh，权重 1', () => {
    const recent = new Date(Date.now() - 180 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const result = getPolicyFreshness(recent);
    expect(result.status).toBe('fresh');
    expect(result.weight).toBe(1);
  });

  it('1-3年为 aging，权重 0.85', () => {
    const aging = new Date(Date.now() - 2 * 365.25 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const result = getPolicyFreshness(aging);
    expect(result.status).toBe('aging');
    expect(result.weight).toBe(0.85);
  });

  it('3年以上为 stale，权重 0.7', () => {
    const result = getPolicyFreshness('2019-06-01');
    expect(result.status).toBe('stale');
    expect(result.weight).toBe(0.7);
  });

  it('空值/无效日期为 unknown，权重 1', () => {
    expect(getPolicyFreshness('').status).toBe('unknown');
    expect(getPolicyFreshness(undefined).weight).toBe(1);
    expect(getPolicyFreshness('invalid-date').status).toBe('unknown');
  });
});

describe('retrieve', () => {
  it('结果按分数降序排列', () => {
    const results = retrieve('深度学习 图像分类', 5);
    for (let i = 0; i < results.length - 1; i++) {
      expect(results[i].score).toBeGreaterThanOrEqual(results[i + 1].score);
    }
  });

  it('结果不超过 topK 条', () => {
    const results = retrieve('选题推荐', 3);
    expect(results.length).toBeLessThanOrEqual(3);
  });

  it('所有结果分数 > 0.01', () => {
    const results = retrieve('大创项目申报', 10);
    for (const r of results) {
      expect(r.score).toBeGreaterThan(0.01);
    }
  });

  it('结果包含必要字段', () => {
    const results = retrieve('挑战杯', 5);
    if (results.length > 0) {
      const r = results[0];
      expect(r).toHaveProperty('type');
      expect(r).toHaveProperty('id');
      expect(r).toHaveProperty('title');
      expect(r).toHaveProperty('content');
      expect(r).toHaveProperty('score');
    }
  });

  it('中文查询能检索到相关文档', () => {
    const results = retrieve('大创项目怎么申报', 5);
    expect(results.length).toBeGreaterThan(0);
  });

  it('不同查询返回不同排序', () => {
    const r1 = retrieve('区块链', 5);
    const r2 = retrieve('深度学习', 5);
    if (r1.length > 0 && r2.length > 0) {
      const titles1 = r1.map((r) => r.title).join(',');
      const titles2 = r2.map((r) => r.title).join(',');
      expect(titles1).not.toBe(titles2);
    }
  });
});

describe('buildContext', () => {
  it('返回字符串', () => {
    const ctx = buildContext('大创项目');
    expect(typeof ctx).toBe('string');
  });

  it('有效查询返回非空上下文', () => {
    const ctx = buildContext('选题推荐');
    expect(ctx.length).toBeGreaterThan(0);
  });

  it('包含检索标记', () => {
    const ctx = buildContext('挑战杯竞赛');
    expect(ctx).toContain('检索');
  });
});

describe('formatSources', () => {
  it('格式化来源列表', () => {
    const docs = [
      { type: 'topic', title: '测试选题', score: 0.567 },
      { type: 'literature', title: '测试文献', score: 0.3 },
    ];
    const sources = formatSources(docs);
    expect(sources).toHaveLength(2);
    expect(sources[0]).toEqual({ type: 'topic', title: '测试选题', relevance: '57%' });
    expect(sources[1]).toEqual({ type: 'literature', title: '测试文献', relevance: '30%' });
  });

  it('空数组返回空数组', () => {
    expect(formatSources([])).toEqual([]);
  });

  it('分数为零时显示 0%', () => {
    const sources = formatSources([{ type: 'test', title: 't', score: 0 }]);
    expect(sources[0].relevance).toBe('0%');
  });
});