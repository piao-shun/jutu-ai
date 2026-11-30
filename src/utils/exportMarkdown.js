// Markdown 导出（P2）：提案 / 商业计划书 / 周报转 .md。
// 格式约定：# 一级标题、## 章节、- 列表；不塞任何 HTML。
// 文件名：{类型}-{标题前 20 字}-{YYYY-MM-DD}.md

function safeTitle(title, fallback) {
  const t = (title || fallback || '未命名').slice(0, 20);
  const cleaned = t.replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

function download(name, content) {
  // 前置 BOM：保证 Word 打开 .md 时中文不乱码
  const blob = new Blob(['\ufeff' + content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function pushSection(lines, title, body) {
  const text = Array.isArray(body) ? body.filter(Boolean).join('\n\n') : body;
  if (!text) return;
  lines.push(`## ${title}`, '', text, '');
}

export function proposalToMarkdown(data) {
  const lines = [`# ${data.projectName || '未命名申报书'}`, ''];
  lines.push('## 基本信息', '', `- 参赛竞赛：${data.competition || '未填'}`, `- 项目类型：${data.projectType || '创新训练'}`, `- 预算：${data.budget || '未填'}`, `- 指导老师：${data.advisor || '未填'}`, '');

  pushSection(lines, '研究背景', data.background);
  pushSection(lines, '拟解决问题', data.problem);
  pushSection(lines, '研究意义', data.significance);
  pushSection(lines, '总体目标', data.overallGoal);
  if (data.specificGoals?.length) {
    lines.push('## 具体目标', '', ...data.specificGoals.filter(Boolean).map((g) => `- ${g}`), '');
  }
  if (data.innovations?.length) {
    lines.push('## 创新点', '', ...data.innovations.filter((i) => i.point).map((i) => `- **${i.point}**：${i.analysis || ''}`), '');
  }
  pushSection(lines, '技术路线', data.techRoute);
  pushSection(lines, '研究方法', data.researchMethod);
  pushSection(lines, '实施步骤', data.implSteps);
  pushSection(lines, '预期成果形式', data.outcomeForm);
  pushSection(lines, '预期成果效果', data.outcomeEffect);
  if (data.schedule?.length) {
    lines.push('## 进度安排', '', ...data.schedule.filter((s) => s.time || s.task).map((s) => `- ${s.time || ''}：${s.task || ''}`), '');
  }
  if (data.members?.length) {
    lines.push('## 团队成员', '', ...data.members.filter((m) => m.name).map((m) => `- ${m.name}（${m.role || '成员'}）：${m.work || ''}`), '');
  }

  download(`申报书-${safeTitle(data.projectName, '未命名')}-${new Date().toISOString().slice(0, 10)}.md`, lines.join('\n'));
}

export function bpToMarkdown(data) {
  const lines = [`# ${data.projectName || '未命名商业计划书'}`, ''];
  lines.push('## 基本信息', '', `- 参赛竞赛：${data.competition || '未填'}`, `- 团队名称：${data.teamName || '未填'}`, `- 口号：${data.slogan || '无'}`, '');

  pushSection(lines, '执行摘要', data.executiveSummary);
  pushSection(lines, '行业背景', data.background);
  pushSection(lines, '产品与服务', [data.productDesc, data.coreFunction, data.techAdvantage]);
  pushSection(lines, '市场分析', [data.marketSize, data.targetUsers, data.competitor, data.swot]);
  pushSection(lines, '商业模式', [data.businessModel, data.revenueStream, data.marketingStrategy]);
  pushSection(lines, '团队介绍', [data.teamIntro, data.teamAdvantage]);
  pushSection(lines, '财务预测', [
    data.financialYear1 && `**第一年**：${data.financialYear1}`,
    data.financialYear3 && `**第三年**：${data.financialYear3}`,
    data.financialYear5 && `**第五年**：${data.financialYear5}`,
    data.fundingNeed && `**融资需求**：${data.fundingNeed}`,
  ]);
  pushSection(lines, '风险与价值', [data.riskAnalysis, data.socialValue, data.personalGrowth]);

  download(`商业计划书-${safeTitle(data.projectName, '未命名')}-${new Date().toISOString().slice(0, 10)}.md`, lines.join('\n'));
}

export function weeklyToMarkdown(report) {
  const lines = [`# 第 ${report.weekNum} 周周报`, '', `- 周期：${report.dateRange || ''}`, ''];

  lines.push('## 本周进展', '');
  const progress = report.progress || [];
  if (progress.length === 0) lines.push('- 无');
  for (const p of progress) {
    lines.push(`- [${p.status === '已完成' ? 'x' : ' '}] ${p.desc}（${p.percent ?? 0}%）`);
  }

  lines.push('', '## 问题清单', '');
  const problems = report.problems || [];
  if (problems.length === 0) lines.push('- 无');
  for (const p of problems) {
    lines.push(`- **${p.severity}**：${p.desc}（${p.solved ? '已解决' : '待解决'}）`);
  }

  lines.push('', '## 下周计划', '');
  const plans = (report.plans || []).filter(Boolean);
  if (plans.length === 0) lines.push('- 无');
  for (const p of plans) {
    lines.push(`- ${p}`);
  }

  if (report.reflection) {
    lines.push('', '## 心得体会', '', report.reflection);
  }

  download(`周报-第${report.weekNum}周-${new Date().toISOString().slice(0, 10)}.md`, lines.join('\n'));
}