function getUnsplashKey() {
  return (typeof localStorage !== 'undefined' && localStorage.getItem('unsplash_key')) || '';
}

const categoryLabels = {
  technology: '科技创新',
  ai: '人工智能',
  education: '教育学习',
  startup: '创业孵化',
  team: '团队协作',
  innovation: '创新思维',
  science: '科学研究',
  business: '商业管理',
  default: '图片素材',
};

const keywordMap = {
  '人工智能|ai|机器学习|深度学习|算法': 'ai',
  '科技|技术|tech|互联网|数字化|编程|代码': 'technology',
  '教育|学习|学校|大学|教学|课程|学生': 'education',
  '创业|startup|商业计划|融资|孵化': 'startup',
  '团队|合作|协作|组队|分工': 'team',
  '创新|innovation|创意|发明|设计': 'innovation',
  '科学|科研|实验|研究|学术': 'science',
  '商业|business|市场|营销|管理': 'business',
};

function buildSvg(category, label, index) {
  const themes = {
    technology: { c1: '#1e3a8a', c2: '#3b82f6' },
    ai: { c1: '#5b21b6', c2: '#8b5cf6' },
    education: { c1: '#065f46', c2: '#10b981' },
    startup: { c1: '#9a3412', c2: '#f97316' },
    team: { c1: '#075985', c2: '#0ea5e9' },
    innovation: { c1: '#831843', c2: '#ec4899' },
    science: { c1: '#3730a3', c2: '#6366f1' },
    business: { c1: '#78350f', c2: '#f59e0b' },
    default: { c1: '#374151', c2: '#6b7280' },
  };
  const t = themes[category] || themes.default;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="${t.c1}"/><stop offset="1" stop-color="${t.c2}"/>
</linearGradient></defs>
<rect width="800" height="600" fill="url(#g)"/>
<circle cx="400" cy="220" r="90" fill="rgba(255,255,255,0.12)"/>
<circle cx="400" cy="220" r="50" fill="rgba(255,255,255,0.2)"/>
<text x="400" y="400" font-size="38" text-anchor="middle" fill="white" font-family="sans-serif" font-weight="bold">${label}</text>
<text x="400" y="450" font-size="22" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-family="sans-serif">No.${index + 1}</text>
<rect x="20" y="20" width="760" height="560" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2" rx="12"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function fallbackImages(query, count) {
  let category = 'default';
  for (const [pattern, cat] of Object.entries(keywordMap)) {
    if (new RegExp(pattern, 'i').test(query)) {
      category = cat;
      break;
    }
  }
  const label = categoryLabels[category] || categoryLabels.default;
  const num = Math.min(count, 6);
  const images = [];
  for (let i = 0; i < num; i++) {
    const svgUrl = buildSvg(category, label, i);
    images.push({
      id: `img-${i}`,
      url: svgUrl,
      thumbnail: svgUrl,
      source: 'svg',
      keyword: query,
      category,
    });
  }
  return images;
}

export async function searchImages(query, count = 6) {
  const UNSPLASH_ACCESS_KEY = getUnsplashKey();
  if (!UNSPLASH_ACCESS_KEY) {
    return fallbackImages(query, count);
  }

  try {
    const q = encodeURIComponent(query);
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${q}&per_page=${count}&orientation=landscape`,
      { headers: { Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}` } }
    );
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data = await res.json();
    if (!data.results || data.results.length === 0) {
      return fallbackImages(query, count);
    }
    return data.results.map((photo, i) => ({
      id: `img-${i}`,
      url: photo.urls.regular,
      thumbnail: photo.urls.small,
      source: 'Unsplash',
      keyword: query,
      photographer: photo.user?.name,
    }));
  } catch (e) {
    return fallbackImages(query, count);
  }
}

export function hasUnsplashKey() {
  return !!getUnsplashKey();
}

export function setUnsplashKey(key) {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('unsplash_key', key);
  }
}