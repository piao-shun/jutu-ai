const categoryColors = {
  technology: { bg: '1a56DB', text: 'ffffff' },
  ai: { bg: '7c3aed', text: 'ffffff' },
  education: { bg: '059669', text: 'ffffff' },
  startup: { bg: 'ea580c', text: 'ffffff' },
  team: { bg: '0284c7', text: 'ffffff' },
  innovation: { bg: 'db2777', text: 'ffffff' },
  science: { bg: '4f46e5', text: 'ffffff' },
  business: { bg: 'b45309', text: 'ffffff' },
  default: { bg: '6b7280', text: 'ffffff' },
};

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

export function searchImages(query, count = 6) {
  let category = 'default';
  for (const [pattern, cat] of Object.entries(keywordMap)) {
    if (new RegExp(pattern, 'i').test(query)) {
      category = cat;
      break;
    }
  }

  const colors = categoryColors[category] || categoryColors.default;
  const label = categoryLabels[category] || categoryLabels.default;
  const num = Math.min(count, 6);
  const images = [];

  for (let i = 0; i < num; i++) {
    const text = encodeURIComponent(`${label} ${i + 1}`);
    images.push({
      id: `img-${i}`,
      url: `https://placehold.co/800x600/${colors.bg}/${colors.text}/png?text=${text}`,
      thumbnail: `https://placehold.co/320x240/${colors.bg}/${colors.text}/png?text=${text}`,
      source: 'placeholder',
      keyword: query,
      category,
    });
  }

  return images;
}