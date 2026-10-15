const PICSUM_BASE = 'https://picsum.photos';

function buildUrl(seed, w = 800, h = 600) {
  return `${PICSUM_BASE}/seed/${seed}/${w}/${h}`;
}

const categorySeeds = {
  technology: ['tech1', 'tech2', 'tech3', 'tech4', 'tech5', 'tech6', 'tech7', 'tech8', 'tech9'],
  ai: ['ai1', 'ai2', 'ai3', 'ai4', 'ai5', 'ai6', 'ai7', 'ai8', 'ai9'],
  education: ['edu1', 'edu2', 'edu3', 'edu4', 'edu5', 'edu6', 'edu7', 'edu8', 'edu9'],
  startup: ['sup1', 'sup2', 'sup3', 'sup4', 'sup5', 'sup6', 'sup7', 'sup8', 'sup9'],
  team: ['team1', 'team2', 'team3', 'team4', 'team5', 'team6', 'team7', 'team8', 'team9'],
  innovation: ['inn1', 'inn2', 'inn3', 'inn4', 'inn5', 'inn6', 'inn7', 'inn8', 'inn9'],
  science: ['sci1', 'sci2', 'sci3', 'sci4', 'sci5', 'sci6', 'sci7', 'sci8', 'sci9'],
  business: ['biz1', 'biz2', 'biz3', 'biz4', 'biz5', 'biz6', 'biz7', 'biz8', 'biz9'],
  default: ['def1', 'def2', 'def3', 'def4', 'def5', 'def6', 'def7', 'def8', 'def9'],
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

export function searchImages(query, count = 6) {
  let category = 'default';
  for (const [pattern, cat] of Object.entries(keywordMap)) {
    if (new RegExp(pattern, 'i').test(query)) {
      category = cat;
      break;
    }
  }

  const seeds = categorySeeds[category] || categorySeeds.default;
  const num = Math.min(count, seeds.length);
  const shuffled = [...seeds].sort(() => Math.random() - 0.5).slice(0, num);

  return shuffled.map((seed, i) => ({
    id: `img-${i}`,
    url: buildUrl(seed, 800, 600),
    thumbnail: buildUrl(seed, 320, 240),
    source: 'Picsum',
    keyword: query,
    category,
  }));
}