// 单次学术 API 请求的超时上限（毫秒）。导出常量是为了让测试能传小毫秒数验证
// 超时行为，无需真等 15 秒。
export const API_TIMEOUT_MS = 15000;

// 统一铁律：所有网络请求都用 AbortController 真取消，不用 Promise.race 假超时——
// race 只是"不再等待"，fetch 仍会在后台跑完白白消耗；真取消后该隐患一并消失。
// 成功失败都在 finally 里 clearTimeout，避免计时器泄漏。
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

function normalizeSemanticScholar(paper) {
  const authors = (paper.authors || []).map((a) => a.name).filter(Boolean).join(', ');
  const keywords = [];
  if (paper.tldr && paper.tldr.text) {
    const tokens = paper.tldr.text.split(/[\s,;]+/).filter((t) => t.length > 2);
    keywords.push(...tokens.slice(0, 5));
  }
  return {
    title: paper.title || '无标题',
    authors: authors || '未知',
    venue: paper.venue || 'Semantic Scholar',
    year: paper.year || 0,
    keywords: keywords.length ? keywords : ['在线检索'],
    abstract: paper.abstract || (paper.tldr ? paper.tldr.text : '暂无摘要'),
    citations: paper.citationCount || 0,
    url: paper.url || (paper.externalIds && paper.externalIds.DOI ? `https://doi.org/${paper.externalIds.DOI}` : ''),
    source: 'Semantic Scholar',
    doi: paper.externalIds && paper.externalIds.DOI ? paper.externalIds.DOI : '',
  };
}

function normalizeOpenAlex(work) {
  const authors = (work.authorships || []).map((a) => a.author && a.author.display_name).filter(Boolean).join(', ');
  const keywords = (work.concepts || []).slice(0, 5).map((c) => c.display_name).filter(Boolean);
  const venue = work.host_venue && work.host_venue.display_name ? work.host_venue.display_name : 'OpenAlex';
  const abstract = reconstructOpenAlexAbstract(work.abstract_inverted_index);
  return {
    title: work.title || '无标题',
    authors: authors || '未知',
    venue,
    year: work.publication_year || 0,
    keywords: keywords.length ? keywords : ['在线检索'],
    abstract: abstract || '暂无摘要',
    citations: work.cited_by_count || 0,
    url: work.doi ? `https://doi.org/${work.doi}` : (work.id || ''),
    source: 'OpenAlex',
    doi: work.doi || '',
  };
}

function reconstructOpenAlexAbstract(invertedIndex) {
  if (!invertedIndex) return '';
  const positions = [];
  for (const [word, indices] of Object.entries(invertedIndex)) {
    for (const idx of indices) {
      positions[idx] = word;
    }
  }
  return positions.filter(Boolean).join(' ');
}

export async function searchSemanticScholar(query, limit = 10) {
  const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=${limit}&fields=title,abstract,authors,year,citationCount,venue,externalIds,url,tldr`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`Semantic Scholar API 错误: ${res.status}`);
  const data = await res.json();
  return (data.data || []).map(normalizeSemanticScholar);
}

export async function searchOpenAlex(query, limit = 10) {
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=${limit}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`OpenAlex API 错误: ${res.status}`);
  const data = await res.json();
  return (data.results || []).map(normalizeOpenAlex);
}

export async function searchAcademic(query, source = 'auto', limit = 10) {
  if (!query || !query.trim()) return [];
  if (source === 'semantic') return searchSemanticScholar(query, limit);
  if (source === 'openalex') return searchOpenAlex(query, limit);
  try {
    return await searchSemanticScholar(query, limit);
  } catch (err) {
    return searchOpenAlex(query, limit);
  }
}