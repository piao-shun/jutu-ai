import { isCloudEnabled, getObsUrl } from '../config/cloud.js';

const CACHE_PREFIX = 'jutu_obs_cache_';
const CACHE_TTL = 1000 * 60 * 30;

function getCached(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw);
    if (Date.now() - ts > CACHE_TTL) return null;
    return data;
  } catch {
    return null;
  }
}

function setCached(key, data) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ data, ts: Date.now() }));
  } catch {
    // quota exceeded, ignore
  }
}

export async function fetchFromObs(key, fallback) {
  if (!isCloudEnabled()) {
    return typeof fallback === 'function' ? fallback() : fallback;
  }

  const url = getObsUrl(key);
  if (!url) {
    return typeof fallback === 'function' ? fallback() : fallback;
  }

  const cached = getCached(key);
  if (cached) return cached;

  try {
    const resp = await fetch(url, { headers: { 'Cache-Control': 'no-cache' } });
    if (!resp.ok) throw new Error(`OBS fetch failed: ${resp.status}`);
    const data = await resp.json();
    setCached(key, data);
    return data;
  } catch (err) {
    console.warn('[OBS] 加载失败，回退本地数据:', err.message);
    return typeof fallback === 'function' ? fallback() : fallback;
  }
}

export async function loadCloudLiteratures(localLiteratures) {
  return fetchFromObs('data/literatures.json', () => localLiteratures);
}

export async function loadCloudPolicies(localPolicies) {
  return fetchFromObs('data/policies.json', () => localPolicies);
}

export async function loadCloudTopics(localTopics) {
  return fetchFromObs('data/topics.json', () => localTopics);
}

export function clearObsCache() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(CACHE_PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}