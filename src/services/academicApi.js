// 文献在线检索（P1-2）：主源 OpenAlex，备源 Crossref，前端直连不经过后端。
// 硬约束：
// - 共享总预算 8 秒：主源 6 秒，备源只用剩余预算（P0 修复第二批 B2：双源串行
//   各 8 秒会让用户最坏等 16 秒）
// - 剩余预算不足 800ms 时放弃备源，直接报超时（不再硬等）
// - 两个源都失败 → 返回 { error }，文案区分"超时"与"请求失败"
// - 空结果与网络失败必须可区分：都搜不到 → []；网络失败 → { error }
// - 内存缓存：key = 关键词小写去空格，TTL 10 分钟，最多 100 条

export const API_TIMEOUT_MS = 6000;
export const TOTAL_BUDGET_MS = 8000;
const MIN_CROSSREF_BUDGET_MS = 800;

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

// 超时/预算参数可注入（测试用 fake timers + 假预算，不真等 8 秒）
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

export async function searchOpenAlex(kw, timeoutMs = API_TIMEOUT_MS) {
  const res = await fetchWithTimeout(OPENALEX_URL(kw), timeoutMs);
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

export async function searchCrossref(kw, timeoutMs = API_TIMEOUT_MS) {
  const res = await fetchWithTimeout(CROSSREF_URL(kw), timeoutMs);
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

// 统一入口：OpenAlex 主源（6 秒）→ Crossref 备源（剩余预算）→ 都失败返回 { error }
// 返回值：结果数组（可能为空，表示"没搜到"）或 { error: "..." }（网络失败/超时）
export async function searchAcademic(kw) {
  const key = cacheKey(kw);
  const cached = cacheGet(key);
  if (cached) return cached;

  const startedAt = Date.now();
  let results = null;
  let primaryTimedOut = false;

  // 主源：固定 6 秒预算
  try {
    results = await searchOpenAlex(kw, API_TIMEOUT_MS);
  } catch (err) {
    primaryTimedOut = err.message?.includes('超时');
    results = null;
  }

  // 主源成功且有结果 → 直接返回（不消耗备源预算）
  if (results && results.length > 0) {
    cacheSet(key, results);
    return results;
  }

  // 备源：只用总预算里的剩余时间；不足 800ms 直接放弃（不硬等）
  const elapsed = Date.now() - startedAt;
  const remaining = TOTAL_BUDGET_MS - elapsed;
  if (remaining < MIN_CROSSREF_BUDGET_MS) {
    return { error: '检索超时，请稍后重试', source: 'timeout' };
  }

  try {
    results = await searchCrossref(kw, remaining);
  } catch (err) {
    // 都失败：文案区分"超时"与"请求失败"
    const backupTimedOut = err.message?.includes('超时');
    return {
      error: primaryTimedOut || backupTimedOut
        ? '检索超时，请稍后重试'
        : '文献检索暂时不可用，请稍后重试或手动补充',
      source: primaryTimedOut || backupTimedOut ? 'timeout' : 'request_failed',
    };
  }

  // 两个源都搜不到 → []（"没搜到"，不是 error）
  cacheSet(key, results);
  return results;
}