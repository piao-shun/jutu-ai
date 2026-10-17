import { callLLM } from './llm.js';
import { hasApiKey } from '../config/ai.js';

const LLM_TIMEOUT = 60000;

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
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('LLM 请求超时，已降级为模板生成')), LLM_TIMEOUT)
    );

    const messages = [
      { role: 'system', content: '你是"炬途"，一个专注于高校科技创新竞赛的助手。请根据项目信息生成申报书内容。只输出正文，不要加标题或前缀。' },
      { role: 'user', content: `项目名称：${ctx.projectName}\n参赛竞赛：${ctx.competition}\n项目类型：${ctx.projectType}\n已有背景：${ctx.background}\n\n${config.prompt}` },
    ];

    const result = await Promise.race([
      callLLM({ messages, temperature: 0.7 }),
      timeoutPromise,
    ]);

    const text = cleanLLMOutput(result.content);
    if (!text) throw new Error('LLM 返回空内容');
    return { text, degraded: false };
  } catch (err) {
    const text = templateGenerate(fieldKey, data);
    return { text, degraded: true, error: err.message };
  }
}

export function parseSpecificGoals(text) {
  const arr = text
    .split('\n')
    .map((l) => l.replace(/^\s*\d+[\.、]\s*/, '').trim())
    .filter(Boolean);
  return arr.length ? arr : [''];
}