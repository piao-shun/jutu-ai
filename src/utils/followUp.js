const FOLLOW_UP_MAP = [
  {
    match: /选题|题目|方向|选什么/,
    suggestions: ['帮我生成这个选题的申报书', '查找相关文献', '这个选题有创新性吗？'],
  },
  {
    match: /申报|申请书|申报书|写.*书/,
    suggestions: ['帮我评估申报书得分', '查找申报书配图', '相关政策有哪些？'],
  },
  {
    match: /文献|论文|检索|查重/,
    suggestions: ['帮我分析文献创新性', '推荐更多相关文献', '如何引用这些文献？'],
  },
  {
    match: /答辩|PPT|展示|演讲/,
    suggestions: ['模拟评委提问', '帮我生成答辩PPT大纲', '答辩常见问题有哪些？'],
  },
  {
    match: /团队|组队|分工|队友/,
    suggestions: ['如何分工最合理？', '团队需要什么技能？', '怎么找合适的队友？'],
  },
  {
    match: /竞赛|比赛|挑战杯|互联网|大创/,
    suggestions: ['这个竞赛有什么要求？', '帮我选择合适的竞赛', '竞赛时间安排'],
  },
  {
    match: /政策|补贴|资助|经费|奖励/,
    suggestions: ['申报流程是什么？', '资助金额多少？', '还有哪些相关政策？'],
  },
  {
    match: /图片|配图|插图|找图/,
    suggestions: ['查找科技创新图片', '查找团队协作图片', '如何插入图片到申报书？'],
  },
  {
    match: /创新|TRIZ|设计思维/,
    suggestions: ['帮我提炼创新点', '创新方法有哪些？', '如何验证创新性？'],
  },
  {
    match: /专业|计算机|通信|机械|电子/,
    suggestions: ['推荐适合我专业的选题', '我的专业适合什么竞赛？', '相关方向文献'],
  },
];

const DEFAULT_SUGGESTIONS = [
  '帮我推荐一个选题',
  '申报书怎么写？',
  '查找相关文献',
];

export function getFollowUpSuggestions(question) {
  for (const { match, suggestions } of FOLLOW_UP_MAP) {
    if (match.test(question)) {
      return suggestions;
    }
  }
  return DEFAULT_SUGGESTIONS;
}