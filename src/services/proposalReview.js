import { executeTool } from './tools.js';
import { rubricDimensions, calculateTotalScore, getImprovementSuggestions } from '../data/rubrics.js';

const CHECK_TO_FIELD = {
  '标题完整性': 'projectName',
  '研究背景充分性': 'background',
  '创新点实质性': 'innovations',
  '技术方案具体性': 'techRoute',
  '竞赛信息准确性': 'competition',
  '团队完整性': 'members',
  '进度安排合理性': 'schedule',
  '政策引用': 'background',
};

const SCORE_TO_FIELD = {
  '功能完备度': null,
  '码道深度使用': 'techRoute',
  '专业贴合与创新': 'background',
  '技术架构与工程质量': 'techRoute',
  '交付规范性': 'projectName',
};

function autoScore(d) {
  const s = {};
  let filled = 0;
  const total = 10;
  if (d.projectName) filled++;
  if (d.competition) filled++;
  if (d.background) filled++;
  if (d.problem) filled++;
  if (d.significance) filled++;
  if (d.overallGoal) filled++;
  if (d.techRoute) filled++;
  if (d.outcomeForm) filled++;
  if (d.members?.filter((m) => m.name).length > 0) filled++;
  if (d.schedule?.filter((s) => s.time).length > 0) filled++;
  s.functionality = Math.round((filled / total) * 100);

  let cu = 40;
  const allText = ((d.techRoute || '') + ' ' + (d.background || '') + ' ' + (d.innovations || []).map((i) => i.point || '').join(' ')).toLowerCase();
  if (/码道|codearts|codeart|ai辅助|ai工具|智能体|agent|大模型|llm|deepseek/.test(allText)) cu += 25;
  if (/代码生成|自动生成|脚手架|scaffold|模板/.test(allText)) cu += 10;
  if (/调试|排错|测试|单元测试|coverage/.test(allText)) cu += 10;
  if (d.members?.filter((m) => m.name).length >= 2) cu += 5;
  if (d.schedule?.filter((s) => s.time).length >= 3) cu += 10;
  s.codearts_usage = Math.min(100, cu);

  s.innovation = d.innovations?.filter((i) => i.point).length >= 2 ? 75 : 50;
  s.tech_quality = d.techRoute && d.researchMethod ? 70 : 40;
  s.delivery = d.projectName && d.background ? 70 : 40;
  return s;
}

export async function runFullReview(data) {
  const reviewResult = await executeTool('review_proposal', {
    title: data.projectName || '',
    background: data.background || '',
    innovations: (data.innovations || []).map((i) => i.point || i || ''),
    techRoute: data.techRoute || '',
    competition: data.competition || '',
    members: (data.members || []).map((m) => m.name).filter(Boolean),
    schedule: (data.schedule || []).map((s) => `${s.time || ''} ${s.task || ''}`).join('; '),
  });

  const scores = autoScore(data);
  const totalScore = calculateTotalScore(scores);
  const suggestions = getImprovementSuggestions(scores);

  const checklist = [];

  for (const check of reviewResult.checks || []) {
    if (check.status !== 'pass') {
      checklist.push({
        id: `review_${check.item}`,
        type: 'review',
        severity: check.status,
        title: check.item,
        detail: check.detail,
        fieldKey: CHECK_TO_FIELD[check.item] || null,
      });
    }
  }

  for (const s of suggestions) {
    checklist.push({
      id: `score_${s.dimension}`,
      type: 'score',
      severity: 'warn',
      title: `${s.dimension}（${s.score}分）`,
      detail: s.suggestion,
      fieldKey: SCORE_TO_FIELD[s.dimension] || null,
    });
  }

  return {
    checklist,
    scores,
    totalScore,
    reviewChecks: reviewResult.checks || [],
    allPassed: checklist.length === 0,
  };
}