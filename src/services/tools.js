import { topics } from '../data/topics.js';
import { literatures } from '../data/literatures.js';
import { competitions } from '../data/competitions.js';
import { majors, fields } from '../data/majors.js';
import { policies, policyCategories, policyLevels } from '../data/policies.js';
import { searchImages } from '../data/imageLibrary.js';
import { calculateTopicSimilarity, findSimilarTopics } from '../utils/similarity.js';
import { retrieve } from './rag.js';

// 工具注册表：definition（传给 LLM API 的完整外层形状）与 handler（本地执行函数）在此单一注册。
// TOOL_DEFINITIONS 与 executeTool 均由本表派生，新增工具只需在此追加一项，无需改动其他位置。
// 注意：definition 必须保持 { type: 'function', function: { name, description, parameters } } 外层形状，
// 因为 agent.js 会把它原样传给 LLM API 的 tools 参数。
const TOOLS = [
  {
    definition: {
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
    handler: execSearchTopics,
  },
  {
    definition: {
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
    handler: execSearchLiterature,
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'get_competitions',
        description: '获取科技创新竞赛列表。返回当前可报名的竞赛信息，包含名称、级别、难度、截止日期等。',
        parameters: { type: 'object', properties: {} },
      },
    },
    handler: execGetCompetitions,
  },
  {
    definition: {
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
    handler: execGenerateProposalOutline,
  },
  {
    definition: {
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
    handler: execAnalyzeNovelty,
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'get_majors_and_fields',
        description: '获取所有支持的专业方向和研究领域列表。用于帮助用户选择筛选条件。',
        parameters: { type: 'object', properties: {} },
      },
    },
    handler: execGetMajorsAndFields,
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'search_policy',
        description: '搜索科技创新相关政策。根据关键词返回相关政策文件，包含政策名称、级别、发布部门、核心内容、申报条件、资助额度等。',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: '搜索关键词（如：大创、挑战杯、创业补贴、专利、税收优惠等）' },
            level: { type: 'string', enum: ['国家级', '省级', '校级'], description: '政策级别筛选（可选）' },
            category: { type: 'string', enum: ['竞赛申报', '资金扶持', '教育培训', '成果转化', '就业创业'], description: '政策类别筛选（可选）：竞赛申报（大创/挑战杯/互联网+/蓝桥杯/数学建模/竞赛奖励）、资金扶持（扶持/税收/奖学金/基金/孵化）、教育培训、成果转化（转化/知识产权/产学研）、就业创业' },
          },
          required: ['query'],
        },
      },
    },
    handler: execSearchPolicy,
  },
  {
    definition: {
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
    handler: execSearchImage,
  },
  {
    definition: {
      type: 'function',
      function: {
        name: 'review_proposal',
        description: '事实核验链。对申报书内容进行多维度核验，包括政策引用、竞赛信息、技术方案合理性、创新点实质性、团队完整性等，返回逐项核验结果和改进建议。',
        parameters: {
          type: 'object',
          properties: {
            title: { type: 'string', description: '项目标题' },
            background: { type: 'string', description: '研究背景' },
            innovations: { type: 'array', items: { type: 'string' }, description: '创新点列表' },
            techRoute: { type: 'string', description: '技术路线' },
            competition: { type: 'string', description: '参赛竞赛名称' },
            members: { type: 'array', items: { type: 'string' }, description: '团队成员姓名列表' },
            schedule: { type: 'string', description: '进度安排描述' },
          },
          required: ['title'],
        },
      },
    },
    handler: execReviewProposal,
  },
];

export const TOOL_DEFINITIONS = TOOLS.map((t) => t.definition);

const HANDLERS = Object.fromEntries(
  TOOLS.map((t) => [t.definition.function.name, t.handler])
);

// executeTool 只负责按名分发，不吞异常：handler 抛出的错误会原样向上传播，
// 由 agent.js 的工具循环统一捕获并回填给模型（见 agent.js 中 executeTool 的调用处）。
// 请勿在此处添加 try/catch，否则错误会在中途被吞掉，agent.js 的统一回填逻辑将收不到真实异常。
// 未知工具名不抛异常，直接返回 { error } 对象，交由调用方按失败结果处理。
export async function executeTool(name, args) {
  const handler = HANDLERS[name];
  if (!handler) return { error: `未知工具：${name}` };
  return handler(args);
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
      matchScore: t.matchScore || 0,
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
  let verifiedLits = literatures.filter((l) => l.verified);
  let dataWarning = '';
  if (verifiedLits.length === 0) {
    verifiedLits = literatures;
    dataWarning = '当前无已核实文献，查重结果基于未核实数据，仅供参考';
  }
  const results = calculateTopicSimilarity(title, keywords, verifiedLits);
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
    dataWarning,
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
async function execSearchImage({ query, count = 6 }) {
  const images = await searchImages(query, count);
  return {
    total: images.length,
    query,
    images,
    tip: '以上为程序生成的示意图（SVG），用于预览排版效果。正式提交申报书时请替换为项目真实照片或截图。',
  };
}
function execReviewProposal({ title, background = '', innovations = [], techRoute = '', competition = '', members = [], schedule = '' }) {
  const checks = [];

  checks.push({
    item: '标题完整性',
    status: title && title.length >= 8 ? 'pass' : 'warn',
    detail: title && title.length >= 8
      ? `标题"${title}"长度合适`
      : '标题过短，建议8字以上，体现技术+应用',
  });

  const bgWords = background ? background.length : 0;
  checks.push({
    item: '研究背景充分性',
    status: bgWords >= 100 ? 'pass' : bgWords >= 50 ? 'warn' : 'error',
    detail: bgWords >= 100
      ? `背景描述${bgWords}字，内容充分`
      : bgWords >= 50
        ? `背景描述${bgWords}字，建议补充数据和现状分析`
        : '研究背景过短或缺失，建议至少100字描述行业现状和问题',
  });

  const validInnovations = innovations.filter(i => i && i.length >= 5);
  checks.push({
    item: '创新点实质性',
    status: validInnovations.length >= 2 ? 'pass' : validInnovations.length >= 1 ? 'warn' : 'error',
    detail: validInnovations.length >= 2
      ? `有${validInnovations.length}个实质性创新点`
      : validInnovations.length >= 1
        ? '仅1个创新点，建议至少2个'
        : '缺少实质性创新点，每个至少5字描述',
  });

  const techKeywords = ['深度学习', '机器学习', '人工智能', '算法', '模型', '框架', '系统', '平台', '数据', '传感器', '嵌入式', '云', '大数据', '区块链', '物联网', 'API', 'React', 'Python', 'Java', 'C++'];
  const hasTech = techKeywords.some(k => techRoute.toLowerCase().includes(k.toLowerCase()));
  checks.push({
    item: '技术方案具体性',
    status: techRoute.length >= 30 && hasTech ? 'pass' : techRoute.length >= 20 ? 'warn' : 'error',
    detail: techRoute.length >= 30 && hasTech
      ? '技术路线包含具体技术名词，方案可行'
      : techRoute.length >= 20
        ? '技术路线较笼统，建议明确使用的技术栈和方法'
        : '技术路线缺失或过短，需描述具体技术方案',
  });

  if (competition) {
    const matchedComp = competitions.find(c =>
      c.shortName === competition || c.name.includes(competition) || c.shortName.includes(competition)
    );
    checks.push({
      item: '竞赛信息准确性',
      status: matchedComp ? 'pass' : 'warn',
      detail: matchedComp
        ? `竞赛"${competition}"匹配成功：${matchedComp.name}`
        : `未找到竞赛"${competition}"，请确认名称是否正确`,
    });
  }

  const validMembers = members.filter(m => m && m.trim());
  checks.push({
    item: '团队完整性',
    status: validMembers.length >= 2 ? 'pass' : validMembers.length >= 1 ? 'warn' : 'error',
    detail: validMembers.length >= 2
      ? `团队${validMembers.length}人，分工可行`
      : validMembers.length >= 1
        ? '仅1人，建议组建2-5人团队'
        : '缺少团队成员信息',
  });

  checks.push({
    item: '进度安排合理性',
    status: schedule.length >= 20 ? 'pass' : schedule.length > 0 ? 'warn' : 'error',
    detail: schedule.length >= 20
      ? '进度安排有具体时间节点'
      : schedule.length > 0
        ? '进度安排较简略，建议按月划分'
        : '缺少进度安排，需制定时间节点',
  });

  const policyKeywords = ['大创', '挑战杯', '互联网+', '蓝桥杯', '数学建模', '创业', '专利', '税收'];
  const mentionedPolicies = policyKeywords.filter(k =>
    (background + techRoute).toLowerCase().includes(k.toLowerCase())
  );
  const matchedPolicies = mentionedPolicies.map(k => {
    const p = policies.find(p => p.title.includes(k) || p.category.includes(k) || p.tags.includes(k));
    return p ? { keyword: k, title: p.title, level: p.level } : null;
  }).filter(Boolean);

  checks.push({
    item: '政策引用核验',
    status: matchedPolicies.length > 0 ? 'pass' : 'warn',
    detail: matchedPolicies.length > 0
      ? `引用了${matchedPolicies.length}条相关政策：${matchedPolicies.map(p => p.title).join('；')}`
      : '未引用具体政策，建议关联大创、挑战杯等政策增强说服力',
  });

  const passed = checks.filter(c => c.status === 'pass').length;
  const warnings = checks.filter(c => c.status === 'warn').length;
  const errors = checks.filter(c => c.status === 'error').length;

  return {
    totalChecks: checks.length,
    passed,
    warnings,
    errors,
    checks,
    overallStatus: errors > 0 ? '需修改' : warnings > 0 ? '基本通过' : '通过',
    summary: errors > 0
      ? `发现${errors}个问题需修改，${warnings}个警告`
      : warnings > 0
        ? `基本通过，有${warnings}个警告可优化`
        : '所有核验项通过',
  };
}