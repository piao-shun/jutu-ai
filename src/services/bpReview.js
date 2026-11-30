const FIELD_LABELS = {
  projectName: '项目名称',
  competition: '参赛竞赛',
  teamName: '团队名称',
  slogan: '口号',
  executiveSummary: '执行摘要',
  background: '行业背景',

  productDesc: '产品描述',
  coreFunction: '核心功能',
  techAdvantage: '技术优势',
  marketSize: '市场规模',
  targetUsers: '目标用户',
  competitor: '竞品分析',
  swot: 'SWOT分析',
  businessModel: '商业模式',
  revenueStream: '盈利方式',
  marketingStrategy: '营销策略',
  teamIntro: '团队简介',
  teamAdvantage: '团队优势',
  financialYear1: '第一年财务预测',
  financialYear3: '第三年财务预测',
  financialYear5: '第五年财务预测',
  fundingNeed: '融资需求',
  riskAnalysis: '风险分析',
  socialValue: '社会价值',
  personalGrowth: '个人成长',
};

const REQUIRED_FIELDS = [
  'projectName', 'teamName', 'executiveSummary', 'productDesc', 'coreFunction',
  'marketSize', 'targetUsers', 'businessModel', 'revenueStream',
  'financialYear1', 'fundingNeed', 'riskAnalysis',
];

const STANDARD_SECTIONS = [
  { key: 'executiveSummary', section: '执行摘要', fields: ['executiveSummary'] },
  { key: 'product', section: '产品与服务', fields: ['productDesc', 'coreFunction', 'techAdvantage'] },
  { key: 'market', section: '市场分析', fields: ['marketSize', 'targetUsers', 'competitor'] },
  { key: 'business', section: '商业模式', fields: ['businessModel', 'revenueStream', 'marketingStrategy'] },
  { key: 'finance', section: '财务预测', fields: ['financialYear1', 'financialYear3', 'financialYear5', 'fundingNeed'] },
  { key: 'risk', section: '风险分析', fields: ['riskAnalysis'] },
];

export function extractNumber(text) {
  if (!text) return null;
  const match = text.match(/(\d+(?:\.\d+)?)\s*(万亿|亿|万|千元|元|%)?/);
  if (!match) return null;
  const value = parseFloat(match[1]);
  const unit = match[2];
  if (unit === '万亿') return value * 1e12;
  if (unit === '亿') return value * 1e8;
  if (unit === '万') return value * 1e4;
  // 千元 在正则里出现过，必须有自己的乘数，否则 "5千元" 会被算成 5
  if (unit === '千元') return value * 1e3;
  return value;
}

// 市场规模是否带了货币单位：只认单位会漏（"2026年预计"也算有数字），
// 必须有单位才能算"有数据支撑"。
export function hasMoneyUnit(text) {
  return /(?:万亿|亿|万|千元|元)/.test(text || '');
}

// 金额以"元"为基准存储，展示时要回到人读得懂的单位
export function formatMoney(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  if (Math.abs(n) >= 1e8) return `${(n / 1e8).toFixed(2)}亿`;
  if (Math.abs(n) >= 1e4) return `${(n / 1e4).toFixed(2)}万`;
  return `${n}`;
}

export function extractRevenue(text) {
  if (!text) return null;
  const match = text.match(/收入\D{0,8}(\d+(?:\.\d+)?)\s*(万亿|亿|万|元)/);
  if (!match) return null;
  const value = parseFloat(match[1]);
  const unit = match[2];
  if (unit === '万亿') return value * 1e12;
  if (unit === '亿') return value * 1e8;
  if (unit === '万') return value * 1e4;
  return value;
}

// SWOT 要素识别：只认中文关键词、英文整词，或"S/W/O/T + 冒号/顿号"的小标题。
// 旧版 /[Ss]/ 会把 business、test、case study 等含字母 s 的文本误判为"已写优势"。
export function missingSwotParts(text) {
  const src = text || '';
  const missing = [];
  if (!/(?:^|\n)\s*[Ss]\s*[:：、]|优势|长处|\bStrengths?\b/i.test(src)) missing.push('优势(S)');
  if (!/(?:^|\n)\s*[Ww]\s*[:：、]|劣势|短板|\bWeakness(?:es)?\b/i.test(src)) missing.push('劣势(W)');
  if (!/(?:^|\n)\s*[Oo]\s*[:：、]|机会|\bOpportunit(?:y|ies)\b/i.test(src)) missing.push('机会(O)');
  if (!/(?:^|\n)\s*[Tt]\s*[:：、]|威胁|\bThreats?\b/i.test(src)) missing.push('威胁(T)');
  return missing;
}

function checkFieldFilled(data, fieldKey) {
  const value = data[fieldKey];
  if (Array.isArray(value)) return value.filter(Boolean).length > 0;
  return Boolean(value && String(value).trim());
}

export function reviewBP(data) {
  const checklist = [];

  for (const fieldKey of REQUIRED_FIELDS) {
    if (!checkFieldFilled(data, fieldKey)) {
      checklist.push({
        id: `missing_${fieldKey}`,
        type: 'format',
        severity: 'error',
        title: `缺少${FIELD_LABELS[fieldKey] || fieldKey}`,
        detail: `标准商业计划书必须包含「${FIELD_LABELS[fieldKey] || fieldKey}」，当前为空，请补充该部分内容。`,
        fieldKey,
      });
    }
  }

  const summaryLen = (data.executiveSummary || '').trim().length;
  if (summaryLen > 0 && summaryLen < 100) {
    checklist.push({
      id: 'format_summary_len',
      type: 'format',
      severity: 'warn',
      title: '执行摘要过短',
      detail: `执行摘要当前 ${summaryLen} 字，标准商业计划书摘要应在 100-600 字，需概括项目、市场、模式、融资要点。`,
      fieldKey: 'executiveSummary',
    });
  } else if (summaryLen > 600) {
    checklist.push({
      id: 'format_summary_long',
      type: 'format',
      severity: 'warn',
      title: '执行摘要过长',
      detail: `执行摘要当前 ${summaryLen} 字，建议精简到 600 字以内，保持"一页纸"高度概括。`,
      fieldKey: 'executiveSummary',
    });
  }

  for (const sec of STANDARD_SECTIONS) {
    const filledCount = sec.fields.filter((f) => checkFieldFilled(data, f)).length;
    if (filledCount === 0) {
      checklist.push({
        id: `section_${sec.key}`,
        type: 'format',
        severity: 'error',
        title: `缺少标准章节：${sec.section}`,
        detail: `商业计划书标准结构必须包含「${sec.section}」章节（涉及：${sec.fields.map((f) => FIELD_LABELS[f] || f).join('、')}）。`,
        fieldKey: sec.fields[0],
      });
    }
  }

  if (checkFieldFilled(data, 'swot')) {
    const missing = missingSwotParts(data.swot);
    if (missing.length > 0) {
      checklist.push({
        id: 'format_swot',
        type: 'format',
        severity: 'warn',
        title: 'SWOT 不完整',
        detail: `SWOT 分析缺少：${missing.join('、')}。标准 SWOT 需四要素齐全。`,
        fieldKey: 'swot',
      });
    }
  }

  if (checkFieldFilled(data, 'marketSize')) {
    const size = extractNumber(data.marketSize);
    if (size === null || size <= 0 || !hasMoneyUnit(data.marketSize)) {
      checklist.push({
        id: 'real_market_number',
        type: 'reality',
        severity: 'warn',
        title: '市场规模缺数据支撑',
        detail: '市场规模未包含具体数字（如"500亿元"），建议引用行业报告数据增强可信度。',
        fieldKey: 'marketSize',
      });
    }
  }

  const r1 = extractRevenue(data.financialYear1);
  const r3 = extractRevenue(data.financialYear3);
  const r5 = extractRevenue(data.financialYear5);
  if (r1 !== null && r3 !== null && r3 <= r1) {
    checklist.push({
      id: 'real_finance_trend',
      type: 'reality',
      severity: 'warn',
      title: '财务预测趋势不合理',
      detail: `第三年预测收入（${formatMoney(r3)}）不高于第一年（${formatMoney(r1)}），成长期项目收入应逐年增长，请检查预测逻辑。`,
      fieldKey: 'financialYear3',
    });
  } else if (r1 !== null && r5 !== null && r5 <= r3) {
    checklist.push({
      id: 'real_finance_trend5',
      type: 'reality',
      severity: 'warn',
      title: '五年预测增长乏力',
      detail: `第五年预测收入（${r5}）不高于第三年（${r3}），请调整预测或说明增长瓶颈原因。`,
      fieldKey: 'financialYear5',
    });
  }

  if (checkFieldFilled(data, 'fundingNeed')) {
    const equity = data.fundingNeed.match(/(\d+(?:\.\d+)?)\s*[%％]/);
    if (equity) {
      const pct = parseFloat(equity[1]);
      if (pct <= 0 || pct >= 50) {
        checklist.push({
          id: 'real_equity',
          type: 'reality',
          severity: 'warn',
          title: '出让股权比例异常',
          detail: `融资需求中出让 ${pct}% 股权，天使轮通常出让 10%-20%，超过 50% 会失去控制权，请核实。`,
          fieldKey: 'fundingNeed',
        });
      }
    } else {
      checklist.push({
        id: 'real_equity_missing',
        type: 'reality',
        severity: 'warn',
        title: '融资结构不完整',
        detail: '融资需求建议写明融资金额、出让股权比例和资金用途（如"融资100万，出让10%股权，用于研发40%/市场30%"）。',
        fieldKey: 'fundingNeed',
      });
    }
  }

  if (checkFieldFilled(data, 'competitor')) {
    if (!/(vs|对比|相比|差异|优于|领先|劣势|传统)/.test(data.competitor) && data.competitor.trim().length < 30) {
      checklist.push({
        id: 'real_competitor',
        type: 'reality',
        severity: 'warn',
        title: '竞品分析缺对比',
        detail: '竞品分析需说明与现有方案的差异和优势（对比维度：效率/成本/体验/价格）。',
        fieldKey: 'competitor',
      });
    }
  }

  if (checkFieldFilled(data, 'targetUsers')) {
    if (!/\d/.test(data.targetUsers)) {
      checklist.push({
        id: 'real_users',
        type: 'reality',
        severity: 'warn',
        title: '目标用户缺画像',
        detail: '目标用户建议量化画像（年龄段、规模、付费意愿），如"18-35岁用户约2亿人"。',
        fieldKey: 'targetUsers',
      });
    }
  }

  const errorCount = checklist.filter((c) => c.severity === 'error').length;
  const warnCount = checklist.filter((c) => c.severity === 'warn').length;
  const formatScore = Math.max(0, 100 - errorCount * 12 - warnCount * 5);

  return {
    checklist,
    errorCount,
    warnCount,
    formatScore,
    allPassed: errorCount === 0 && warnCount === 0,
  };
}

export function formatBPForPreview(data) {
  const sections = [];
  if (data.projectName) sections.push(`项目名称：${data.projectName}`);
  if (data.competition) sections.push(`参赛竞赛：${data.competition}`);
  if (data.teamName) sections.push(`团队：${data.teamName}`);
  if (data.slogan) sections.push(`口号：${data.slogan}`);
  for (const sec of STANDARD_SECTIONS) {
    const parts = sec.fields.filter((f) => checkFieldFilled(data, f)).map((f) => `【${FIELD_LABELS[f] || f}】${data[f]}`);
    if (parts.length) sections.push(`\n■ ${sec.section}\n${parts.join('\n')}`);
  }
  if (checkFieldFilled(data, 'swot')) sections.push(`\n■ SWOT分析\n${data.swot}`);
  if (checkFieldFilled(data, 'socialValue')) sections.push(`\n■ 社会价值\n${data.socialValue}`);
  if (checkFieldFilled(data, 'personalGrowth')) sections.push(`\n■ 个人成长\n${data.personalGrowth}`);
  return sections.join('\n');
}