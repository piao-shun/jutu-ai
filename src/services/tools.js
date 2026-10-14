import { topics } from '../data/topics.js';
import { literatures } from '../data/literatures.js';
import { competitions } from '../data/competitions.js';
import { majors, fields } from '../data/majors.js';
import { policies, policyCategories, policyLevels } from '../data/policies.js';
import { calculateTopicSimilarity, findSimilarTopics } from '../utils/similarity.js';
import { retrieve } from './rag.js';

export const TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'search_topics',
      description: '搜索科创选题。根据用户的专业、兴趣领域或关键词，返回匹配的选题推荐。',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: '搜索关键词' },
          major: { type: 'string', description: '专业方向（可选）' },
          field: { type: 'string', description: '感兴趣领域（可选）' },
          difficulty: { type: 'string', enum: ['入门级', '进阶级', '挑战级'], description: '难度偏好（可选）' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_literature',
      description: '搜索学术文献。根据关键词返回相关文献列表，包含标题、作者、摘要、引用数等。',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: '搜索关键词' },
          field: { type: 'string', description: '研究领域（可选）' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_competitions',
      description: '获取科技创新竞赛列表。返回当前可报名的竞赛信息，包含名称、级别、难度、截止日期等。',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_proposal_outline',
      description: '生成申报书大纲。根据选题标题和关键词，自动生成一份完整的申报书框架，包含研究背景、目标、创新点、技术路线等。',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: '项目标题' },
          keywords: { type: 'array', items: { type: 'string' }, description: '关键词列表' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'analyze_novelty',
      description: '选题查重分析。输入选题标题和关键词，分析已有文献中的相似度，判断选题创新性，给出差异化建议。',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: '选题标题' },
          keywords: { type: 'array', items: { type: 'string' }, description: '关键词列表' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_majors_and_fields',
      description: '获取所有支持的专业方向和研究领域列表。用于帮助用户选择筛选条件。',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_policy',
      description: '搜索科技创新相关政策。根据关键词返回相关政策文件，包含政策名称、级别、发布部门、核心内容、申报条件、资助额度等。',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: '搜索关键词（如：大创、挑战杯、创业补贴、专利、税收优惠等）' },
          level: { type: 'string', enum: ['国家级', '省级', '校级'], description: '政策级别筛选（可选）' },
          category: { type: 'string', description: '政策类别筛选（可选，如：大创项目、挑战杯、税收优惠等）' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_image',
      description: '搜索与关键词相关的图片，用于商业计划书、申报书等文档配图。返回多张相关图片的URL和预览信息。',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: '图片搜索关键词（中英文均可，如：人工智能、education、startup、technology等）' },
          count: { type: 'number', description: '返回图片数量（默认6，最多12）' },
        },
        required: ['query'],
      },
    },
  },
];

export async function executeTool(name, args) {
  switch (name) {
    case 'search_topics':
      return execSearchTopics(args);
    case 'search_literature':
      return execSearchLiterature(args);
    case 'get_competitions':
      return execGetCompetitions();
    case 'generate_proposal_outline':
      return execGenerateProposalOutline(args);
    case 'analyze_novelty':
      return execAnalyzeNovelty(args);
    case 'get_majors_and_fields':
      return execGetMajorsAndFields();
    case 'search_policy':
      return execSearchPolicy(args);
    case 'search_image':
      return execSearchImage(args);
    default:
      return { error: `未知工具: ${name}` };
  }
}

function execSearchTopics({ query, major, field, difficulty }) {
  let result = topics;
  if (major) result = result.filter((t) => t.major === major);
  if (field) result = result.filter((t) => t.fields.includes(field));
  if (difficulty) result = result.filter((t) => t.difficulty === difficulty);
  if (query) {
    const similar = findSimilarTopics(query, [], result);
    result = similar.slice(0, 5).map((t) => ({ ...t, matchScore: t.similarity }));
  }
  return {
    total: result.length,
    topics: result.slice(0, 5).map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      major: t.major,
      fields: t.fields,
      difficulty: t.difficulty,
      innovations: t.innovations,
      skills: t.skills,
      matchScore: t.matchScore,
    })),
  };
}

function execSearchLiterature({ query, field }) {
  let result = literatures;
  if (field) result = result.filter((l) => l.field === field);
  if (query) {
    const q = query.toLowerCase();
    result = result.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.abstract.toLowerCase().includes(q) ||
        l.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }
  return {
    total: result.length,
    literatures: result.slice(0, 5).map((l) => ({
      id: l.id,
      title: l.title,
      authors: l.authors,
      venue: l.venue,
      year: l.year,
      abstract: l.abstract.slice(0, 150),
      keywords: l.keywords,
      citations: l.citations,
      field: l.field,
    })),
  };
}

function execGetCompetitions() {
  return {
    total: competitions.length,
    competitions: competitions.map((c) => ({
      id: c.id,
      shortName: c.shortName,
      fullName: c.fullName,
      level: c.level,
      difficulty: c.difficulty,
      deadline: c.deadline,
      intro: c.intro.slice(0, 100),
    })),
  };
}

function execGenerateProposalOutline({ title, keywords = [] }) {
  const relevantTopics = findSimilarTopics(title, keywords, topics).slice(0, 3);
  const relevantLits = calculateTopicSimilarity(title, keywords, literatures).slice(0, 3);

  return {
    title,
    outline: {
      researchBackground: `随着${keywords.join('、')}领域的快速发展，相关技术在实际应用中日益受到关注。本项目拟围绕"${title}"展开研究。`,
      problem: `当前在${keywords.join('、')}方向存在效率、精度或适用性方面的不足，需要新的技术方案来突破瓶颈。`,
      significance: `理论意义：探索${keywords[0] || '该领域'}的新方法；实际意义：为相关应用场景提供技术方案。`,
      objectives: [
        `构建一套基于${keywords[0] || '相关技术'}的解决方案`,
        '验证方案的可行性和有效性',
        '形成可复用的技术成果',
      ],
      innovations: relevantTopics[0]?.innovations || ['方法创新', '应用创新', '效率优化'],
      techRoute: `采用${relevantTopics[0]?.skills?.join('、') || '相关技术'}，按"需求分析→方案设计→原型实现→测试验证"推进。`,
      expectedOutcomes: '原型系统一套、技术报告一份、软件著作权一项（拟）',
      schedule: [
        { time: '第1-2月', task: '文献调研和方案设计' },
        { time: '第3-5月', task: '核心功能开发' },
        { time: '第6月', task: '测试验证和优化' },
        { time: '第7月', task: '撰写报告和答辩准备' },
      ],
    },
    referenceTopics: relevantTopics.map((t) => ({ title: t.title, similarity: t.similarity })),
    referenceLiteratures: relevantLits.map((l) => ({ title: l.title, similarity: l.similarity })),
  };
}

function execAnalyzeNovelty({ title, keywords = [] }) {
  const results = calculateTopicSimilarity(title, keywords, literatures);
  const topSimilar = results.filter((r) => r.similarity > 5).slice(0, 10);
  const avgSim = topSimilar.length > 0
    ? Math.round(topSimilar.reduce((s, r) => s + r.similarity, 0) / topSimilar.length)
    : 0;

  const fieldsCount = {};
  topSimilar.forEach((r) => { fieldsCount[r.field] = (fieldsCount[r.field] || 0) + 1; });
  const crowdedFields = Object.entries(fieldsCount).sort((a, b) => b[1] - a[1]).slice(0, 3).map((f) => f[0]);
  const suggestions = fields.filter((f) => !crowdedFields.includes(f)).slice(0, 4);

  return {
    averageSimilarity: avgSim,
    similarCount: topSimilar.length,
    crowdedFields,
    innovationSuggestions: suggestions,
    topSimilar: topSimilar.slice(0, 5).map((l) => ({ title: l.title, authors: l.authors, similarity: l.similarity })),
    conclusion: avgSim > 30
      ? '该选题与已有研究相似度较高，建议寻找差异化角度'
      : avgSim > 15
        ? '该选题有一定研究基础，仍有创新空间'
        : '该选题创新性较强，研究空间较大',
  };
}

function execGetMajorsAndFields() {
  return { majors, fields };
}
function execSearchPolicy({ query, level, category }) {
  let result = policies;
  if (level) result = result.filter((p) => p.level === level);
  if (category) result = result.filter((p) => p.category === category);
  if (query) {
    const q = query.toLowerCase();
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.category.toLowerCase().includes(q)
    );
  }
  return {
    total: result.length,
    policies: result.slice(0, 5).map((p) => ({
      id: p.id,
      title: p.title,
      level: p.level,
      category: p.category,
      issuer: p.issuer,
      year: p.year,
      deadline: p.deadline,
      summary: p.summary,
      keyPoints: p.keyPoints,
      eligibility: p.eligibility,
      funding: p.funding,
    })),
  };
}
function execSearchImage({ query, count = 6 }) {
  const num = Math.min(count, 12);
  const keywords = query.replace(/\s+/g, ',').toLowerCase();
  const images = [];

  for (let i = 0; i < num; i++) {
    const seed = Math.floor(Math.random() * 10000);
    images.push({
      id: `img-${i}`,
      url: `https://loremflickr.com/800/600/${keywords}?lock=${seed}`,
      thumbnail: `https://loremflickr.com/320/240/${keywords}?lock=${seed}`,
      source: 'Flickr',
      keyword: query,
    });
  }

  return {
    total: images.length,
    query,
    images,
    tip: '点击图片可查看大图，长按可保存。这些图片来自 Flickr 开放图库，可用于文档配图。',
  };
}