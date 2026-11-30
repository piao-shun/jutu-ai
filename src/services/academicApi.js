// 文献在线检索（P1-2）：主源 OpenAlex，备源 Crossref，前端直连不经过后端。
// 硬约束：
// - 8 秒超时（AbortController 真取消，finally clearTimeout）
// - OpenAlex 失败或返回空 → 自动降级 Crossref
// - 两个源都失败 → 返回 { error }，绝不返回空数组冒充成功
// - 空结果与网络失败必须可区分：都搜不到 → []；网络失败 → { error }
// - 内存缓存：key = 关键词小写去空格，TTL 10 分钟，最多 100 条

export const API_TIMEOUT_MS = 8000;

const CACHE = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX = 100;

function cacheKey(kw) {
  return kw.toLowerCase().replace(/\s+/g, '');
}

function cacheGet(key) {
  const entry = CACHE.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    CACHE.delete(key);
    return null;
  }
  return entry.results;
}

function cacheSet(key, results) {
  if (CACHE.size >= CACHE_MAX) {
    CACHE.delete(CACHE.keys().next().value);
  }
  CACHE.set(key, { ts: Date.now(), results });
}

export async function fetchWithTimeout(url, ms = API_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`请求超时（${ms}ms）`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

const OPENALEX_URL = (kw) =>
  `https://api.openalex.org/works?search=${encodeURIComponent(kw)}&per-page=5&mailto=2419944347@qq.com`;
const CROSSREF_URL = (kw) =>
  `https://api.crossref.org/works?query=${encodeURIComponent(kw)}&rows=5`;

export async function searchOpenAlex(kw) {
  const res = await fetchWithTimeout(OPENALEX_URL(kw));
  if (!res.ok) throw new Error(`OpenAlex HTTP ${res.status}`);
  const data = await res.json();
  return (data.results || [])
    .map((w) => {
      const authorships = w.authorships || [];
      const authors = authorships
        .slice(0, 3)
        .map((a) => a.author?.display_name)
        .filter(Boolean);
      // 最多 3 个，多则加"等"
      if (authorships.length > 3) authors.push('等');
      return {
        title: w.display_name || '',
        authors,
        year: w.publication_year || null,
        doi: (w.doi || '').replace('https://doi.org/', ''),
        url: w.id || '',
        cited_by_count: w.cited_by_count || 0,
        source: w.primary_location?.source?.display_name || '',
      };
    })
    .filter((r) => r.title);
}

export async function searchCrossref(kw) {
  const res = await fetchWithTimeout(CROSSREF_URL(kw));
  if (!res.ok) throw new Error(`Crossref HTTP ${res.status}`);
  const data = await res.json();
  return ((data.message || {}).items || [])
    .map((item) => ({
      title: (item.title || [])[0] || '',
      authors: (item.author || []).slice(0, 3).map((a) => a.family).filter(Boolean),
      year: item.issued?.['date-parts']?.[0]?.[0] || null,
      doi: item.DOI || '',
      url: item.DOI ? `https://doi.org/${item.DOI}` : '',
      cited_by_count: item['is-referenced-by-count'] || 0,
      source: (item['container-title'] || [])[0] || '',
    }))
    .filter((r) => r.title);
}

// 统一入口：OpenAlex 主源 → Crossref 备源 → 都失败返回 { error }
// 返回值：结果数组（可能为空，表示"没搜到"）或 { error: "..." }（网络失败）
export async function searchAcademic(kw) {
  const key = cacheKey(kw);
  const cached = cacheGet(key);
  if (cached) return cached;

  let results;
  try {
    results = await searchOpenAlex(kw);
    if (results.length === 0) results = await searchCrossref(kw);
  } catch {
    try {
      results = await searchCrossref(kw);
    } catch {
      return { error: '文献检索暂时不可用，请稍后重试或手动补充' };
    }
  }

  cacheSet(key, results);
  return results;
}