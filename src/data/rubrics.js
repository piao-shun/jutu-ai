export const rubricDimensions = [
  {
    key: 'innovation',
    label: '创新性',
    weight: 25,
    description: '选题的新颖程度、方法创新、应用创新',
    criteria: [
      { score: 90, desc: '选题高度新颖，方法或应用有显著创新，国内外少见类似工作' },
      { score: 75, desc: '选题较新颖，在方法或应用上有明确创新点' },
      { score: 60, desc: '有一定创新性，但与现有工作有较多相似之处' },
      { score: 40, desc: '创新性不足，与已有研究高度相似' },
    ],
  },
  {
    key: 'feasibility',
    label: '技术可行性',
    weight: 20,
    description: '技术路线的合理性、团队技术能力匹配度',
    criteria: [
      { score: 90, desc: '技术路线清晰合理，团队具备相关技术能力，可行性高' },
      { score: 75, desc: '技术路线基本可行，团队有部分相关基础' },
      { score: 60, desc: '技术路线有不确定性，需补充技术能力' },
      { score: 40, desc: '技术路线不清晰或团队技术差距较大' },
    ],
  },
  {
    key: 'application',
    label: '应用价值',
    weight: 20,
    description: '成果的实际应用前景和社会/经济价值',
    criteria: [
      { score: 90, desc: '应用前景广阔，有明确落地场景和较大社会/经济价值' },
      { score: 75, desc: '有较好应用价值，落地场景明确' },
      { score: 60, desc: '有一定应用价值，但落地场景需进一步探索' },
      { score: 40, desc: '应用价值有限，缺乏明确落地场景' },
    ],
  },
  {
    key: 'completeness',
    label: '文档完整性',
    weight: 15,
    description: '申报书各部分填写完整度、逻辑连贯性',
    criteria: [
      { score: 90, desc: '各部分填写完整，逻辑严密，表述专业' },
      { score: 75, desc: '基本完整，个别部分需补充或优化' },
      { score: 60, desc: '有部分缺失或逻辑不够连贯' },
      { score: 40, desc: '多处缺失，表述不专业' },
    ],
  },
  {
    key: 'team',
    label: '团队配置',
    weight: 10,
    description: '团队规模合理性、专业互补性、分工明确性',
    criteria: [
      { score: 90, desc: '团队规模合理，专业互补，分工明确' },
      { score: 75, desc: '团队配置较好，分工较清晰' },
      { score: 60, desc: '团队配置一般，互补性不足' },
      { score: 40, desc: '团队配置不合理或分工不清' },
    ],
  },
  {
    key: 'schedule',
    label: '进度合理性',
    weight: 10,
    description: '时间安排的科学性、里程碑设置合理性',
    criteria: [
      { score: 90, desc: '进度安排科学，里程碑合理，留有余量' },
      { score: 75, desc: '进度安排基本合理' },
      { score: 60, desc: '进度偏紧或偏松，需调整' },
      { score: 40, desc: '进度安排不合理' },
    ],
  },
];

export function calculateTotalScore(scores) {
  let total = 0;
  let totalWeight = 0;
  for (const dim of rubricDimensions) {
    const score = scores[dim.key] || 0;
    total += score * dim.weight;
    totalWeight += dim.weight;
  }
  return Math.round(total / totalWeight);
}

export function getScoreLevel(score) {
  if (score >= 85) return { level: '优秀', color: '#10B981', desc: '申报书质量优秀，建议直接提交' };
  if (score >= 75) return { level: '良好', color: '#3B82F6', desc: '申报书质量良好，小幅优化后可提交' };
  if (score >= 60) return { level: '合格', color: '#F59E0B', desc: '申报书基本合格，建议针对薄弱项改进' };
  return { level: '待改进', color: '#EF4444', desc: '申报书需要较多改进，建议逐项完善' };
}

export function getImprovementSuggestions(scores) {
  const suggestions = [];
  for (const dim of rubricDimensions) {
    const score = scores[dim.key] || 0;
    if (score < 60) {
      suggestions.push({
        dimension: dim.label,
        priority: '高',
        suggestion: `${dim.label}得分较低（${score}分），${dim.criteria[3].desc}。建议重点改进：${dim.description}。`,
      });
    } else if (score < 75) {
      suggestions.push({
        dimension: dim.label,
        priority: '中',
        suggestion: `${dim.label}有提升空间（${score}分），参考：${dim.criteria[1].desc}。`,
      });
    }
  }
  return suggestions.sort((a, b) => {
    const order = { 高: 0, 中: 1, 低: 2 };
    return order[a.priority] - order[b.priority];
  });
}