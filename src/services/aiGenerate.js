import { callLLM } from './llm.js';
import { hasApiKey } from '../config/ai.js';
import { templateGenerateBP } from '../data/bpTemplates.js';
import { retrieve } from './rag.js';


const FIELD_CONFIG = {
  background: { label: '研究背景', prompt: '请根据项目信息撰写研究背景，从行业现状和问题出发，用数据说明问题严重性。只输出正文，不要加标题。' },
  problem: { label: '问题描述', prompt: '请根据项目信息撰写问题描述，聚焦要解决的具体问题。只输出正文，不要加标题。' },
  significance: { label: '研究意义', prompt: '请根据项目信息撰写研究意义，分理论意义和实际意义。只输出正文，不要加标题。' },
  overallGoal: { label: '总体目标', prompt: '请根据项目信息撰写总体目标，一句话概括。只输出正文，不要加标题。' },
  specificGoals: { label: '具体目标', prompt: '请根据项目信息撰写3个具体目标，每个目标一行，尽量可量化。只输出正文，每行一个目标，不加编号。' },
  techRoute: { label: '技术路线', prompt: '请根据项目信息撰写技术路线，描述技术方案的整体路线。只输出正文，不要加标题。' },
  researchMethod: { label: '研究方法', prompt: '请根据项目信息撰写研究方法。只输出正文，不要加标题。' },
  implSteps: { label: '实施步骤', prompt: '请根据项目信息撰写实施步骤，用编号列表。只输出正文。' },
  outcomeForm: { label: '成果形式', prompt: '请根据项目信息撰写预期成果形式。只输出正文。' },
  outcomeEffect: { label: '预期效果', prompt: '请根据项目信息撰写预期效果。只输出正文。' },
};

const BP_FIELD_CONFIG = {
  executiveSummary: { label: '执行摘要', prompt: '请根据项目信息撰写商业计划书的执行摘要，一页纸概括全盘，包含项目定位、目标用户、核心产品、商业模式、团队亮点和融资需求。不超过500字。' },
  background: { label: '行业背景', prompt: '请根据项目信息撰写行业背景，从行业现状和痛点出发，用数据说明问题严重性和市场机会。' },
  policySupport: { label: '政策支持', prompt: '请根据项目信息撰写相关政策支持，引用具体政策名称和条款，说明政策对项目的利好。' },
  productDesc: { label: '产品描述', prompt: '请根据项目信息撰写产品描述，包括一句话定义、核心功能、技术架构和用户流程。' },
  coreFunction: { label: '核心功能', prompt: '请根据项目信息撰写核心功能，列3-5个核心功能，每个用"功能名+用户场景+价值"描述。' },
  techAdvantage: { label: '技术优势', prompt: '请根据项目信息撰写技术优势，包括技术壁垒、专利/软著、算法/架构优势。' },
  marketSize: { label: '市场规模', prompt: '请根据项目信息撰写市场规模分析，用TAM-SAM-SOM模型，引用数据来源。' },
  targetUsers: { label: '目标用户', prompt: '请根据项目信息撰写目标用户画像，包括用户特征、需求痛点、付费意愿。' },
  competitor: { label: '竞品分析', prompt: '请根据项目信息撰写竞品分析，列3-5个竞品，对比功能/价格/优劣，总结差异化定位。' },
  swot: { label: 'SWOT分析', prompt: '请根据项目信息撰写SWOT分析，每项2-3条具体内容，结合S+O制定增长策略，W+T制定防御策略。' },
  businessModel: { label: '商业模式', prompt: '请根据项目信息撰写商业模式，用商业模式画布9模块描述，确保逻辑自洽。' },
  revenueStream: { label: '盈利方式', prompt: '请根据项目信息撰写盈利方式，包括收入来源、定价策略、盈亏平衡点。' },
  marketingStrategy: { label: '营销策略', prompt: '请根据项目信息撰写营销策略，包括获客渠道、获客成本、用户留存、增长策略和阶段性计划。' },
  teamIntro: { label: '团队简介', prompt: '请根据项目信息撰写团队简介，每人一段包含角色+专业+能力+经历，强调互补性。' },
  teamAdvantage: { label: '团队优势', prompt: '请根据项目信息撰写团队核心优势，突出技术能力、行业理解和执行力。' },
  financialYear1: { label: '第一年财务', prompt: '请根据项目信息撰写第一年财务预测，包括收入、支出、净利润和里程碑。收入基于用户数×客单价推导。' },
  financialYear3: { label: '第三年财务', prompt: '请根据项目信息撰写第三年财务预测，包括收入、支出、净利润和用户规模目标。' },
  financialYear5: { label: '第五年财务', prompt: '请根据项目信息撰写第五年财务预测，包括收入、支出、净利润和业务拓展计划。' },
  fundingNeed: { label: '融资需求', prompt: '请根据项目信息撰写融资需求，包括金额、出让股权比例、资金用途分配和预期里程碑。' },
  riskAnalysis: { label: '风险分析', prompt: '请根据项目信息撰写风险分析，包括技术/市场/团队/资金/政策风险，每个风险写应对策略。' },
  socialValue: { label: '社会价值', prompt: '请根据项目信息撰写社会价值，包括直接社会效益、间接社会效益、可量化指标和对标SDG。' },
  personalGrowth: { label: '个人成长', prompt: '请根据项目信息撰写个人成长价值，包括团队成员通过项目获得的能力提升和职业发展。' },
};

export function buildContext(data) {
  return {
    projectName: data.projectName || '本项目',
    competition: data.competition || '未指定',
    projectType: data.projectType || '创新训练',
    background: data.background || '',
    problem: data.problem || '',
  };
}

export function templateGenerate(fieldKey, data) {
  const name = data.projectName || '本项目';

  const templates = {
    background: `随着相关领域的快速发展，${name}的研究日益受到关注。当前存在的主要问题包括：现有方案在效率、精度或适用性方面仍有不足，亟需新的技术方案来突破瓶颈。本项目拟围绕${name}展开研究，探索创新解决方案。`,
    problem: `当前在${name}相关方向存在以下问题：现有方案在效率、精度或适用性方面仍有不足，需要新的技术方案来突破瓶颈。具体而言，传统方法难以满足实际场景中的实时性和准确性要求。`,
    significance: `本项目的理论意义在于探索${name}的新方法和新思路，丰富相关领域的研究成果。实际意义在于为相关应用场景提供可行的技术方案，同时培养团队的科研创新能力和工程实践能力。`,
    overallGoal: `构建一套基于${name}的创新方案，验证其可行性和有效性，为相关应用场景提供技术支撑。`,
    specificGoals: `实现${name}的核心功能模块\n完成方案的设计与实现\n通过实验验证方案的有效性`,
    techRoute: `采用模块化设计思路，按照"需求分析→方案设计→原型实现→测试验证"的路线推进。首先进行需求分析和文献调研，然后设计技术方案，接着开发原型系统，最后进行实验验证和优化。`,
    researchMethod: '文献调研法、实验对比法、原型验证法',
    implSteps: '1. 调研文献和现有方案\n2. 设计技术方案\n3. 开发原型系统\n4. 实验验证和优化\n5. 撰写报告和论文',
    outcomeForm: '原型系统一套、技术报告一份、软件著作权一项（拟）',
    outcomeEffect: `在目标指标上达到预期效果，形成可复用的技术方案，为${name}的实际应用提供参考。`,
  };

  return templates[fieldKey] || templates.background;
}

function cleanLLMOutput(text) {
  if (!text) return '';
  return text
    .replace(/^```[a-z]*\n?/g, '')
    .replace(/\n?```$/g, '')
    .replace(/^(好的，)?以下是[^：]*：?\n*/i, '')
    .trim();
}

export async function generateField(fieldKey, data) {
  const config = FIELD_CONFIG[fieldKey];
  if (!config) throw new Error(`未知字段: ${fieldKey}`);

  if (!hasApiKey()) {
    const text = templateGenerate(fieldKey, data);
    return { text, degraded: true };
  }

  try {
    const ctx = buildContext(data);

    const messages = [
      { role: 'system', content: '你是"炬途"，一个专注于高校科技创新竞赛的助手。请根据项目信息生成申报书内容。只输出正文，不要加标题或前缀。' },
      { role: 'user', content: `项目名称：${ctx.projectName}\n参赛竞赛：${ctx.competition}\n项目类型：${ctx.projectType}\n已有背景：${ctx.background}\n\n${config.prompt}` },
    ];

    // 超时改由 llm.js 的 AbortController 真取消（60s），不再套外层 Promise.race 假超时：
    // 那层 race 只是"不再等待"，请求仍会在后台跑完白白消耗；真取消后该隐患一并消失。
    const result = await callLLM({ messages, temperature: 0.7 });

    const text = cleanLLMOutput(result.content);
    if (!text) throw new Error('LLM 返回空内容');
    return { text, degraded: false };
  } catch (err) {
    const text = templateGenerate(fieldKey, data);
    // 对外文案保持不变：超时（现为 llm.js 的"模型请求超时（Xms）"）统一提示原提示；其它错误原样透传
    const error = err.message && err.message.includes('超时')
      ? 'LLM 请求超时，已降级为模板生成'
      : err.message;
    return { text, degraded: true, error };
  }
}

export async function generateBPField(fieldKey, data) {
  const config = BP_FIELD_CONFIG[fieldKey];
  if (!config) throw new Error(`未知BP字段: ${fieldKey}`);

  if (!hasApiKey()) {
    const text = templateGenerateBP(fieldKey, data);
    return { text, degraded: true };
  }

  try {
    const name = data.projectName || '本项目';
    const team = data.teamName || '本团队';
    const ragContext = retrieve(`${name} ${config.label} 商业计划书`, 3);
    const ragText = ragContext.map((d) => `- ${d.title}：${d.content.slice(0, 150)}`).join('\n');

    const messages = [
      { role: 'system', content: '你是"炬途"，一个专注于高校创新创业竞赛的助手。请根据项目信息和参考知识生成商业计划书内容。只输出正文，不要加标题或前缀。' },
      { role: 'user', content: `项目名称：${name}\n团队名称：${team}\n参赛竞赛：${data.competition || '互联网+'}\n已有信息：${JSON.stringify(Object.fromEntries(Object.entries(data).filter(([k]) => data[k])))}\n\n参考知识：\n${ragText}\n\n${config.prompt}` },
    ];

    // 超时改由 llm.js 的 AbortController 真取消（60s），不再套外层 Promise.race 假超时：
    // 那层 race 只是"不再等待"，请求仍会在后台跑完白白消耗；真取消后该隐患一并消失。
    const result = await callLLM({ messages, temperature: 0.7 });

    const text = cleanLLMOutput(result.content);
    if (!text) throw new Error('LLM 返回空内容');
    return { text, degraded: false };
  } catch (err) {
    const text = templateGenerateBP(fieldKey, data);
    // 对外文案保持不变：超时（现为 llm.js 的"模型请求超时（Xms）"）统一提示原提示；其它错误原样透传
    const error = err.message && err.message.includes('超时')
      ? 'LLM 请求超时，已降级为模板生成'
      : err.message;
    return { text, degraded: true, error };
  }
}

export function parseSpecificGoals(text) {
  const arr = text
    .split('\n')
    .map((l) => l.replace(/^\s*\d+[\.、]\s*/, '').trim())
    .filter(Boolean);
  return arr.length ? arr : [''];
}