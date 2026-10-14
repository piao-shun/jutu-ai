export const rubricDimensions = [
  {
    key: 'functionality',
    label: '功能完备度',
    weight: 30,
    description: '核心业务功能的完成度与可用性；功能逻辑顺畅、操作流畅；界面交互与用户体验专业度',
    criteria: [
      { score: 90, desc: '核心功能全部完成且可用，交互流畅，UX专业度高' },
      { score: 75, desc: '主要功能完成，交互基本流畅，UX较好' },
      { score: 60, desc: '部分功能完成，交互有瑕疵，UX一般' },
      { score: 40, desc: '核心功能缺失，交互不流畅，UX差' },
    ],
  },
  {
    key: 'codearts_usage',
    label: '码道深度使用',
    weight: 25,
    description: '码道在开发全流程的覆盖度（环境搭建、代码生成、调试排错、文档生成等）；Prompt设计质量与工具使用效率；使用证明材料的完整性与真实性',
    criteria: [
      { score: 90, desc: '全流程使用码道，Prompt质量高，证明材料完整真实' },
      { score: 75, desc: '大部分流程使用码道，Prompt质量较好，有证明材料' },
      { score: 60, desc: '部分流程使用码道，Prompt一般，证明材料不全' },
      { score: 40, desc: '较少使用码道，缺乏证明材料' },
    ],
  },
  {
    key: 'innovation',
    label: '专业贴合与创新',
    weight: 25,
    description: '贴合实际需求与落地合理性；差异化创新点；场景特色与行业洞察',
    criteria: [
      { score: 90, desc: '高度贴合实际需求，创新点突出，有深刻行业洞察' },
      { score: 75, desc: '较好贴合需求，有明确创新点，有场景特色' },
      { score: 60, desc: '基本贴合需求，创新性一般' },
      { score: 40, desc: '脱离实际需求，缺乏创新' },
    ],
  },
  {
    key: 'tech_quality',
    label: '技术架构与工程质量',
    weight: 15,
    description: '技术选型合理，架构稳定；代码结构规范性、可维护性；结合华为云其他服务提升能力',
    criteria: [
      { score: 90, desc: '技术选型优秀，架构稳定，代码规范，结合华为云服务' },
      { score: 75, desc: '技术选型合理，代码较规范，可维护' },
      { score: 60, desc: '技术选型一般，代码规范性不足' },
      { score: 40, desc: '架构不稳定，代码混乱' },
    ],
  },
  {
    key: 'delivery',
    label: '交付规范性',
    weight: 5,
    description: '提交材料完整性、格式符合要求；说明文档清晰，可按文档复现作品',
    criteria: [
      { score: 90, desc: '材料完整，文档清晰，可完全复现' },
      { score: 75, desc: '材料基本完整，文档较清晰' },
      { score: 60, desc: '材料有缺失，文档不够清晰' },
      { score: 40, desc: '材料不完整，缺乏文档' },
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
  if (score >= 85) return { level: '优秀', color: '#10B981', desc: '作品质量优秀，建议直接提交' };
  if (score >= 75) return { level: '良好', color: '#3B82F6', desc: '作品质量良好，小幅优化后可提交' };
  if (score >= 60) return { level: '合格', color: '#F59E0B', desc: '作品基本合格，建议针对薄弱项改进' };
  return { level: '待改进', color: '#EF4444', desc: '作品需要较多改进，建议逐项完善' };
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