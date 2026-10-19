import { callLLM } from './llm.js';
import { getConfig, hasApiKey } from '../config/ai.js';
import { scoreAnswer, scoringDimensions } from '../data/defenseQuestions.js';

const LLM_TIMEOUT = 60000;
const DIM_KEYS = scoringDimensions.map((d) => d.key);

function calcTotal(scores) {
  return Math.round(
    DIM_KEYS.reduce((sum, k, i) => sum + scores[k] * scoringDimensions[i].weight, 0)
  );
}

function levelOf(total) {
  return total >= 80 ? '优秀' : total >= 60 ? '良好' : '需改进';
}

async function scoreWithLLM(answer, question) {
  const cfg = getConfig();
  const dimsDesc = scoringDimensions
    .map((d) => `"${d.key}"(${d.label}, 权重${Math.round(d.weight * 100)}%)`)
    .join('、');
  const prompt = `你是科创竞赛答辩评委。请对学生回答进行评分。

【评委提问】
${question.q}

【学生回答】
${answer}

请从以下维度打分（0-100 整数）：${dimsDesc}

只返回严格 JSON，不要 markdown 代码块，格式：
{"scores":{"completeness":0,"logic":0,"clarity":0,"innovation":0},"suggestions":["建议1","建议2"]}`;

  const messages = [
    { role: 'system', content: cfg.systemPrompt },
    { role: 'user', content: prompt },
  ];
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('LLM 评分超时')), LLM_TIMEOUT);
  });
  let resp;
  try {
    resp = await Promise.race([
      callLLM({ messages, temperature: 0.3, stream: false }),
      timeoutPromise,
    ]);
  } finally {
    clearTimeout(timeoutId);
  }
  const content = typeof resp === 'string' ? resp : resp?.content;
  const match = typeof content === 'string' ? content.match(/\{[\s\S]*\}/) : null;
  if (!match) throw new Error('LLM 返回格式异常');

  const parsed = JSON.parse(match[0]);
  const scores = {};
  for (const k of DIM_KEYS) {
    const v = Number(parsed.scores?.[k]);
    if (!Number.isFinite(v) || v < 0 || v > 100) throw new Error('LLM 分数异常');
    scores[k] = Math.round(v);
  }
  const suggestions = Array.isArray(parsed.suggestions) && parsed.suggestions.length
    ? parsed.suggestions.map(String).slice(0, 5)
    : ['回答质量不错，继续保持！'];
  const total = calcTotal(scores);
  return { scores, total, suggestions, level: levelOf(total), mode: 'llm' };
}

export async function scoreDefenseAnswer(answer, question) {
  const ruleResult = scoreAnswer(answer, question);
  if (!hasApiKey()) {
    return { ...ruleResult, mode: 'rule' };
  }
  try {
    return await scoreWithLLM(answer, question);
  } catch (err) {
    console.warn('[defenseReview] LLM 评分失败，退回规则评分:', err.message);
    return { ...ruleResult, mode: 'rule', degraded: true, llmError: err.message };
  }
}