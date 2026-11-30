import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  searchAcademic,
  searchOpenAlex,
  searchCrossref,
  fetchWithTimeout,
  API_TIMEOUT_MS,
} from '../academicApi.js';

// mock fetch：监听 signal abort 后自己 reject，否则 abort 了 promise 也不会结束
function abortableFetch() {
  return vi.fn((url, opts) => new Promise((_, reject) => {
    opts.signal.addEventListener('abort', () => {
      const e = new Error('The operation was aborted');
      e.name = 'AbortError';
      reject(e);
    });
  }));
}

function okOpenAlex(overrides = {}) {
  return {
    ok: true,
    json: async () => ({
      results: [{
        id: 'https://openalex.org/W123',
        display_name: '深度学习研究',
        publication_year: 2023,
        doi: 'https://doi.org/10.1000/abc',
        cited_by_count: 42,
        authorships: [
          { author: { display_name: '张伟' } },
          { author: { display_name: '李明' } },
          { author: { display_name: '王芳' } },
          { author: { display_name: '赵六' } },
        ],
        primary_location: { source: { display_name: '计算机学报' } },
        ...overrides,
      }],
    }),
  };
}

function okCrossref(items) {
  return { ok: true, json: async () => ({ message: { items } }) };
}

describe('searchAcademic 文献在线检索', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('OpenAlex 正常返回 → 字段映射正确（authors 截 3 个加"等"）', async () => {
    const fetchMock = vi.fn((url) => {
      expect(String(url)).toContain('api.openalex.org');
      expect(String(url)).toContain('mailto=2419944347@qq.com');
      return Promise.resolve(okOpenAlex());
    });
    vi.stubGlobal('fetch', fetchMock);

    const results = await searchAcademic('深度学习');

    expect(results).toHaveLength(1);
    expect(results[0]).toEqual({
      title: '深度学习研究',
      authors: ['张伟', '李明', '王芳', '等'],
      year: 2023,
      doi: '10.1000/abc',
      url: 'https://openalex.org/W123',
      cited_by_count: 42,
      source: '计算机学报',
    });
  });

  it('OpenAlex 超时/失败 → 自动降级 Crossref，结果正确', async () => {
    const fetchMock = vi.fn((url) => {
      if (String(url).includes('openalex')) return Promise.reject(new TypeError('Failed to fetch'));
      return Promise.resolve(okCrossref([
        { title: ['Crossref 文献'], DOI: '10.2000/xyz', issued: { 'date-parts': [[2022]] }, author: [{ family: 'Smith' }] },
      ]));
    });
    vi.stubGlobal('fetch', fetchMock);

    const results = await searchAcademic('AI');

    expect(results).toHaveLength(1);
    expect(results[0]).toEqual({
      title: 'Crossref 文献',
      authors: ['Smith'],
      year: 2022,
      doi: '10.2000/xyz',
      url: 'https://doi.org/10.2000/xyz',
      cited_by_count: 0,
      source: '',
    });
    expect(String(fetchMock.mock.calls[0][0])).toContain('openalex');
    expect(String(fetchMock.mock.calls[1][0])).toContain('crossref');
  });

  it('两个源都失败 → 返回 error，不返回空数组', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));

    const results = await searchAcademic('两个源都失败的冷门测试词');

    expect(results).toEqual({ error: '文献检索暂时不可用，请稍后重试或手动补充' });
  });

  it('同一关键词连搜两次 → 第二次命中缓存，fetch 只调用 1 次', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(okOpenAlex()));
    vi.stubGlobal('fetch', fetchMock);

    await searchAcademic('缓存测试关键词');
    await searchAcademic('缓存测试关键词');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('两个源都返回空 → 返回 []（没搜到，不是 error）', async () => {
    vi.stubGlobal('fetch', vi.fn((url) => {
      if (String(url).includes('openalex')) {
        return Promise.resolve({ ok: true, json: async () => ({ results: [] }) });
      }
      return Promise.resolve(okCrossref([]));
    }));

    const results = await searchAcademic('不存在的冷门关键词');

    expect(results).toEqual([]);
  });

  it('缓存 TTL 10 分钟过期后 → fetch 重新调用', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(() => Promise.resolve(okOpenAlex()));
    vi.stubGlobal('fetch', fetchMock);

    await searchAcademic('TTL 过期测试词');
    vi.advanceTimersByTime(10 * 60 * 1000 + 1);
    await searchAcademic('TTL 过期测试词');

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('缓存最多 100 条：超出后最早的被淘汰', async () => {
    const fetchMock = vi.fn((url) => {
      // 每个关键词返回不同标题，便于区分
      const kw = decodeURIComponent(String(url).split('search=')[1] || '').split('&')[0];
      return Promise.resolve({
        ok: true,
        json: async () => ({ results: [{ id: 'https://openalex.org/Wx', display_name: `标题-${kw}`, publication_year: 2023, doi: '', cited_by_count: 0, authorships: [], primary_location: { source: { display_name: '' } } }] }),
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    // 填 100 条 + 1 条，第一条应被淘汰
    const keywords = [];
    for (let i = 0; i < 101; i++) keywords.push(`淘汰测试词${i}`);
    await Promise.all(keywords.map((kw) => searchAcademic(kw)));

    // 重新搜第 1 个关键词（最早写入，应已淘汰）→ fetch 再次调用
    const callsBefore = fetchMock.mock.calls.length;
    await searchAcademic(keywords[0]);
    expect(fetchMock.mock.calls.length).toBe(callsBefore + 1);
    // 搜第 101 个（最新写入，仍在缓存）→ 不再调用
    await searchAcademic(keywords[100]);
    expect(fetchMock.mock.calls.length).toBe(callsBefore + 1);
  });
});

describe('fetchWithTimeout', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('导出 API_TIMEOUT_MS = 8000', () => {
    expect(API_TIMEOUT_MS).toBe(8000);
  });

  it('超时 → reject 请求超时错误，且计时器清理、signal aborted', async () => {
    vi.useFakeTimers();
    const fetchMock = abortableFetch();
    vi.stubGlobal('fetch', fetchMock);

    const resultPromise = fetchWithTimeout('https://api.test/x', 1000);
    const expectation = expect(resultPromise).rejects.toThrow('请求超时（1000ms）');
    await vi.advanceTimersByTimeAsync(1000);
    await expectation;

    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('正常返回 → res 透传，计时器清理', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true })));

    const res = await fetchWithTimeout('https://api.test/x', 1000);

    expect(res.ok).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});