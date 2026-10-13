import { describe, it, expect } from 'vitest';
import { tokenize, jaccardSimilarity, cosineSimilarityText, calculateTopicSimilarity } from '../similarity.js';

describe('tokenize', () => {
  it('空输入返回空数组', () => {
    expect(tokenize('')).toEqual([]);
    expect(tokenize(null)).toEqual([]);
  });

  it('英文分词', () => {
    const result = tokenize('hello world');
    expect(result).toContain('hello');
    expect(result).toContain('world');
  });

  it('中文保留', () => {
    const result = tokenize('深度学习图像分类');
    expect(result.length).toBeGreaterThan(0);
  });

  it('混合大小写转小写', () => {
    const result = tokenize('Hello WORLD');
    expect(result).toContain('hello');
    expect(result).toContain('world');
  });
});

describe('jaccardSimilarity', () => {
  it('空集相似度为0', () => {
    expect(jaccardSimilarity([], [])).toBe(0);
  });

  it('完全相同相似度为1', () => {
    expect(jaccardSimilarity(['a', 'b'], ['a', 'b'])).toBe(1);
  });

  it('完全不同相似度为0', () => {
    expect(jaccardSimilarity(['a'], ['b'])).toBe(0);
  });

  it('部分重叠', () => {
    const sim = jaccardSimilarity(['a', 'b', 'c'], ['a', 'b', 'd']);
    expect(sim).toBeCloseTo(2 / 4);
  });
});

describe('cosineSimilarityText', () => {
  it('空文本相似度为0', () => {
    expect(cosineSimilarityText('', 'test')).toBe(0);
    expect(cosineSimilarityText('test', '')).toBe(0);
  });

  it('相同文本相似度为1', () => {
    expect(cosineSimilarityText('hello world', 'hello world')).toBeCloseTo(1);
  });

  it('不同文本相似度在0~1之间', () => {
    const sim = cosineSimilarityText('hello world', 'hello foo');
    expect(sim).toBeGreaterThan(0);
    expect(sim).toBeLessThan(1);
  });
});

describe('calculateTopicSimilarity', () => {
  const mockLits = [
    { id: 1, title: '深度学习图像分类', abstract: '卷积神经网络', keywords: ['深度学习', 'CNN'], field: 'AI' },
    { id: 2, title: '区块链溯源系统', abstract: '分布式账本', keywords: ['区块链', '溯源'], field: '区块链' },
  ];

  it('返回所有文献并按相似度排序', () => {
    const results = calculateTopicSimilarity('深度学习', ['CNN'], mockLits);
    expect(results).toHaveLength(2);
    expect(results[0].similarity).toBeGreaterThanOrEqual(results[1].similarity);
  });

  it('相似度为0~100的整数', () => {
    const results = calculateTopicSimilarity('test', ['test'], mockLits);
    results.forEach((r) => {
      expect(r.similarity).toBeGreaterThanOrEqual(0);
      expect(r.similarity).toBeLessThanOrEqual(100);
      expect(Number.isInteger(r.similarity)).toBe(true);
    });
  });
});