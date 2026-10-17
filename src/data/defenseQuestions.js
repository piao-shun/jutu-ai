export const defenseTypes = [
  { key: 'project', label: '项目申报答辩', icon: '📝', desc: '面向评审专家介绍项目创新性和可行性' },
  { key: 'competition', label: '竞赛答辩', icon: '🏆', desc: '竞赛现场展示和问答环节' },
  { key: 'graduation', label: '毕业答辩', icon: '🎓', desc: '毕业设计/论文答辩' },
];

export const difficultyLevels = [
  { key: 'easy', label: '简单', desc: '基础问题，适合初次练习' },
  { key: 'medium', label: '中等', desc: '有一定深度，考察理解能力' },
  { key: 'hard', label: '困难', desc: '深入追问，考察综合能力' },
];

export const defenseQuestions = {
  project: {
    easy: [
      { q: '请简要介绍你的项目名称和核心目标。', hints: ['一句话概括项目做什么', '说明解决什么问题', '点明核心目标'] },
      { q: '你的项目面向什么用户群体？', hints: ['明确目标用户', '说明使用场景', '量化用户规模'] },
      { q: '项目使用了哪些主要技术？', hints: ['列出核心技术栈', '说明选择理由', '突出技术亮点'] },
      { q: '你的团队有几位成员？各自分工是什么？', hints: ['团队规模', '明确分工', '体现协作'] },
      { q: '项目目前进展到什么阶段？', hints: ['当前进度', '已完成的工作', '下一步计划'] },
    ],
    medium: [
      { q: '你的项目与现有方案相比，最大的创新点是什么？', hints: ['对比现有方案', '突出差异化', '量化优势'] },
      { q: '项目中遇到的最大技术挑战是什么？如何解决的？', hints: ['具体问题描述', '解决思路', '最终方案'] },
      { q: '你如何验证项目的可行性和有效性？', hints: ['验证方法', '测试数据', '结果分析'] },
      { q: '项目的商业化前景如何？有什么盈利模式？', hints: ['市场分析', '盈利方式', '竞争壁垒'] },
      { q: '如果给你更多时间和资源，你会如何改进项目？', hints: ['改进方向', '具体方案', '预期效果'] },
    ],
    hard: [
      { q: '请从技术、市场、团队三个维度分析项目的风险，并给出应对策略。', hints: ['三维风险分析', '具体应对策略', '风险等级评估'] },
      { q: '评委认为你的技术方案过于复杂，请用3分钟说服我们这是必要的。', hints: ['复杂度必要性', '简化代价', '技术权衡'] },
      { q: '如果你的项目被大公司复制，你的核心竞争力是什么？', hints: ['核心壁垒', '差异化优势', '长期竞争力'] },
      { q: '请说明项目的关键技术指标，并与行业标杆进行对比。', hints: ['量化指标', '对比标杆', '差距分析'] },
      { q: '项目的数据安全和隐私保护方案是什么？如何合规？', hints: ['安全方案', '隐私保护', '合规措施'] },
    ],
  },
  competition: {
    easy: [
      { q: '请用1分钟介绍你的参赛作品。', hints: ['简洁开场白', '作品亮点', '吸引注意力'] },
      { q: '为什么选择参加这个竞赛？', hints: ['竞赛认同感', '作品匹配度', '个人成长'] },
      { q: '你的作品最大的特色是什么？', hints: ['独特卖点', '视觉展示', '一句话概括'] },
      { q: '团队是如何组建的？', hints: ['组建过程', '成员互补', '共同目标'] },
      { q: '参赛过程中学到了什么？', hints: ['技术成长', '团队协作', '项目管理'] },
    ],
    medium: [
      { q: '你的作品在同类参赛作品中有什么优势？', hints: ['竞品分析', '差异化', '评委视角'] },
      { q: '如果评委质疑你的作品实用性，你如何回应？', hints: ['用户验证', '实际场景', '数据支撑'] },
      { q: '作品的完成度如何？还有哪些未实现的功能？', hints: ['诚实评估', '完成度量化', '后续规划'] },
      { q: '开发过程中如何平衡功能丰富度和开发时间？', hints: ['优先级管理', 'MVP策略', '时间分配'] },
      { q: '你的作品如何体现竞赛主题？', hints: ['主题理解', '作品呼应', '创意表达'] },
    ],
    hard: [
      { q: '前一组评委给出了较低的创新性评分，请就此进行辩护。', hints: ['创新点梳理', '评分标准理解', '有理有据'] },
      { q: '如果只能保留作品的一个功能，你选哪个？为什么？', hints: ['核心功能', '价值判断', '用户需求'] },
      { q: '请分析你的作品在真实部署中可能遇到的3个问题。', hints: ['部署场景', '问题预判', '解决方案'] },
      { q: '与上一届获奖作品相比，你的作品进步在哪里？', hints: ['历届对比', '技术进步', '理念创新'] },
      { q: '如果给你一次重来的机会，你会做哪些不同的决策？', hints: ['反思能力', '决策分析', '经验总结'] },
    ],
  },
  graduation: {
    easy: [
      { q: '请简要介绍你的毕业设计题目。', hints: ['题目含义', '研究范围', '关键词'] },
      { q: '为什么选择这个课题？', hints: ['选题动机', '研究意义', '个人兴趣'] },
      { q: '你的毕设主要做了哪些工作？', hints: ['工作内容', '工作量', '成果产出'] },
      { q: '使用了什么研究方法？', hints: ['方法论', '具体方法', '适用性'] },
      { q: '毕设的指导老师给了你什么建议？', hints: ['导师指导', '改进方向', '收获体会'] },
    ],
    medium: [
      { q: '你的研究有哪些不足之处？', hints: ['客观分析', '局限性', '改进方向'] },
      { q: '论文的核心结论是什么？如何得出的？', hints: ['结论陈述', '论证过程', '数据支撑'] },
      { q: '你的工作与已有研究有什么区别？', hints: ['文献调研', '创新点', '对比分析'] },
      { q: '研究中遇到了什么困难？如何克服的？', hints: ['具体困难', '解决过程', '经验总结'] },
      { q: '这个研究有什么实际应用价值？', hints: ['应用场景', '价值体现', '推广可能'] },
    ],
    hard: [
      { q: '评委认为你的研究深度不够，请详细说明你的理论分析过程。', hints: ['理论框架', '分析深度', '推导过程'] },
      { q: '如果继续这个方向的研究，下一步会做什么？', hints: ['研究规划', '延伸方向', '深入问题'] },
      { q: '请解释你论文中第X章的核心算法/模型，并回答为什么选择它。', hints: ['算法细节', '选择理由', '对比替代'] },
      { q: '你的实验设计是否严谨？有没有对照组？', hints: ['实验方法', '变量控制', '结果可信度'] },
      { q: '请用专业术语精确表述你的研究贡献，并说明其学术价值。', hints: ['术语准确', '贡献界定', '学术定位'] },
    ],
  },
};

export const scoringDimensions = [
  { key: 'completeness', label: '内容完整性', weight: 0.3, desc: '是否全面回答了问题的各个方面' },
  { key: 'logic', label: '逻辑性', weight: 0.25, desc: '回答是否有条理，层次是否清晰' },
  { key: 'clarity', label: '表达清晰度', weight: 0.25, desc: '语言是否简洁明了，易于理解' },
  { key: 'innovation', label: '创新性', weight: 0.2, desc: '是否有独特见解或创新观点' },
];

export function getRandomQuestions(type, difficulty, count = 5) {
  const pool = defenseQuestions[type]?.[difficulty] || [];
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, Math.min(count, pool.length));
}

export function scoreAnswer(answer, question) {
  const len = answer.length;
  const hasStructure = /[\n\r]/.test(answer) || /[首先|其次|然后|最后|第一|第二]/.test(answer);
  const hasData = /\d+[%率]/.test(answer) || /[对比|分析|验证|测试]/.test(answer);
  const hasExample = /[例如|比如|举个例子|具体来说]/.test(answer);
  const hasInnovation = /[创新|独特|区别|不同|优势|改进]/.test(answer);

  const scores = {
    completeness: Math.min(100, Math.round(len / 3)),
    logic: hasStructure ? 80 : 40,
    clarity: len > 50 && len < 500 ? 80 : len >= 500 ? 60 : 30,
    innovation: hasInnovation ? 75 : 35,
  };

  if (hasData) scores.completeness = Math.min(100, scores.completeness + 15);
  if (hasExample) scores.clarity = Math.min(100, scores.clarity + 10);
  if (hasStructure) scores.logic = Math.min(100, scores.logic + 10);

  const total = Math.round(
    scores.completeness * scoringDimensions[0].weight +
    scores.logic * scoringDimensions[1].weight +
    scores.clarity * scoringDimensions[2].weight +
    scores.innovation * scoringDimensions[3].weight
  );

  const suggestions = [];
  if (scores.completeness < 60) suggestions.push('回答不够充分，建议补充更多细节和数据支撑');
  if (scores.logic < 60) suggestions.push('缺乏条理性，建议使用"首先、其次、最后"等结构化表达');
  if (scores.clarity < 60) suggestions.push('表达不够清晰，建议适当举例说明');
  if (scores.innovation < 50) suggestions.push('创新性不足，建议突出与现有方案的差异和优势');
  if (suggestions.length === 0) suggestions.push('回答质量不错，继续保持！');

  return { scores, total, suggestions, level: total >= 80 ? '优秀' : total >= 60 ? '良好' : '需改进' };
}