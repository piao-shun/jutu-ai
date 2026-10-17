import { describe, it, expect, vi, beforeEach } from 'vitest';
import { searchSemanticScholar, searchOpenAlex, searchAcademic } from '../academicApi.js';

global.fetch = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
});

describe('searchSemanticScholar', () => {
  it('正常返回归一化文献', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          {
            title: 'Deep Learning Survey',
            abstract: 'A survey of deep learning.',
            authors: [{ name: 'Alice' }, { name: 'Bob' }],
            year: 2023,
            citationCount: 42,
            venue: 'Nature',
            externalIds: { DOI: '10.1/abc' },
            url: 'https://example.com/paper1',
            tldr: { text: 'deep learning survey methods' },
          },
        ],
      }),
    });
    const results = await searchSemanticScholar('deep learning', 5);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe('Deep Learning Survey');
    expect(results[0].authors).toBe('Alice, Bob');
    expect(results[0].year).toBe(2023);
    expect(results[0].citations).toBe(42);
    expect(results[0].source).toBe('Semantic Scholar');
    expect(results[0].doi).toBe('10.1/abc');
    expect(results[0].keywords.length).toBeGreaterThan(0);
  });

  it('API 错误时抛异常', async () => {
    fetch.mockResolvedValue({ ok: false, status: 429 });
    await expect(searchSemanticScholar('test')).rejects.toThrow('Semantic Scholar API 错误: 429');
  });

  it('空数据返回空数组', async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => ({ data: [] }) });
    const results = await searchSemanticScholar('nothing');
    expect(results).toEqual([]);
  });

  it('缺少字段时使用默认值', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ title: 'Test' }] }),
    });
    const results = await searchSemanticScholar('test');
    expect(results[0].authors).toBe('未知');
    expect(results[0].venue).toBe('Semantic Scholar');
    expect(results[0].year).toBe(0);
  });
});

describe('searchOpenAlex', () => {
  it('正常返回归一化文献', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          {
            title: 'Graph Neural Networks',
            authorships: [{ author: { display_name: 'Charlie' } }],
            host_venue: { display_name: 'ICML' },
            publication_year: 2022,
            cited_by_count: 100,
            doi: '10.2/xyz',
            concepts: [{ display_name: 'graph' }, { display_name: 'neural' }],
            abstract_inverted_index: { 'Graph': [0], 'neural': [1], 'networks': [2] },
          },
        ],
      }),
    });
    const results = await searchOpenAlex('graph neural', 5);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe('Graph Neural Networks');
    expect(results[0].authors).toBe('Charlie');
    expect(results[0].venue).toBe('ICML');
    expect(results[0].year).toBe(2022);
    expect(results[0].citations).toBe(100);
    expect(results[0].source).toBe('OpenAlex');
    expect(results[0].abstract).toBe('Graph neural networks');
  });

  it('API 错误时抛异常', async () => {
    fetch.mockResolvedValue({ ok: false, status: 500 });
    await expect(searchOpenAlex('test')).rejects.toThrow('OpenAlex API 错误: 500');
  });
});

describe('searchAcademic', () => {
  it('空查询返回空数组', async () => {
    const results = await searchAcademic('');
    expect(results).toEqual([]);
  });

  it('source=semantic 直接调 Semantic Scholar', async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => ({ data: [{ title: 'S1' }] }) });
    const results = await searchAcademic('test', 'semantic');
    expect(results[0].title).toBe('S1');
  });

  it('source=openalex 直接调 OpenAlex', async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => ({ results: [{ title: 'O1' }] }) });
    const results = await searchAcademic('test', 'openalex');
    expect(results[0].title).toBe('O1');
  });

  it('auto 模式 Semantic Scholar 失败时回退 OpenAlex', async () => {
    fetch
      .mockResolvedValueOnce({ ok: false, status: 429 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [{ title: 'Fallback' }] }) });
    const results = await searchAcademic('test', 'auto');
    expect(results[0].title).toBe('Fallback');
  });
});