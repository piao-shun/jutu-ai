import { retrieve, formatSources } from './rag.js';
import { knowledgeBase } from '../data/knowledge.js';
import { topics } from '../data/topics.js';
import { literatures } from '../data/literatures.js';
import { competitions } from '../data/competitions.js';
import { policies } from '../data/policies.js';
import { searchImages } from '../data/imageLibrary.js';
import { majors } from '../data/majors.js';
import { tokenize, jaccardSimilarity } from '../utils/similarity.js';

const QUESTION_PATTERNS = [
  { pattern: /选题|题目|选什么|方向/, handler: 'topicAdvice' },
  { pattern: /申报|申请书|申报书|写.*书/, handler: 'proposalAdvice' },
  { pattern: /文献|论文|检索|查重/, handler: 'literatureAdvice' },
  { pattern: /答辩|PPT|展示|演讲/, handler: 'defenseAdvice' },
  { pattern: /团队|组队|分工|队友/, handler: 'teamAdvice' },
  { pattern: /竞赛|比赛|挑战杯|互联网|大创/, handler: 'competitionAdvice' },
  { pattern: /创新|TRIZ|设计思维/, handler: 'innovationAdvice' },
  { pattern: /专业|计算机|通信|机械|电子|自动化/, handler: 'majorAdvice' },
  { pattern: /政策|补贴|资助|经费|奖励|税收|专利|知识产权|扶持|基金|贷款|报销|保研|学分|孵化/, handler: 'policyAdvice' },
  { pattern: /图片|配图|插图|找图|搜图|image|图库/, handler: 'imageAdvice' },
];

function matchKnowledge(question) {
  const qTokens = new Set(tokenize(question));
  let bestMatch = null;
  let bestScore = 0;
  for (const item of knowledgeBase) {
    const itemTokens = new Set(tokenize(item.question + ' ' + item.answer));
    const score = jaccardSimilarity(qTokens, itemTokens);
    if (score > bestScore) { bestScore = score; bestMatch = item; }
  }
  return { match: bestMatch, score: bestScore };
}

function topicAdvice(question, docs) {
  const relevantTopics = docs.filter(d => d.type === 'topic').slice(0, 5);
  const knowledgeMatch = matchKnowledge(question);
  
  let response = '';
  
  if (knowledgeMatch.score > 0.05 && knowledgeMatch.match) {
    response += knowledgeMatch.match.answer + '\n\n';
  }
  
  if (relevantTopics.length > 0) {
    response += `📋 **为你推荐以下热门选题：**\n\n`;
    for (const t of relevantTopics) {
      response += `**${t.title}**\n`;
      response += `  ${t.content.slice(0, 120)}...\n\n`;
    }
    response += `💡 提示：点击左侧"选题推荐"可查看更多课题详情，点击"一键生成申报书"可直接创建申报草案。`;
  } else {
    response += `找选题可以从以下方向入手：\n1. 从课程项目中延伸，加入创新元素\n2. 关注竞赛主题和往届获奖作品\n3. 观察生活痛点，用技术思维解决\n4. 跟踪前沿论文，思考落地场景\n5. 结合专业特色，发挥独特视角\n\n💡 建议在"选题推荐"页面浏览全部课题，或告诉我你的专业和兴趣方向，我可以做更精准的推荐。`;
  }
  
  return response;
}

function proposalAdvice(question, docs) {
  const knowledgeMatch = matchKnowledge(question);
  if (knowledgeMatch.score > 0.05 && knowledgeMatch.match) {
    return knowledgeMatch.match.answer + '\n\n💡 提示：点击左侧"申报书生成器"可使用分步向导自动生成申报草案。';
  }
  
  return `申报书通常包含以下部分：\n\n1. **项目名称**：简洁有吸引力，体现技术+应用\n2. **研究背景**：从行业现状和问题出发，用数据说明问题严重性\n3. **研究意义**：分理论意义和实际意义\n4. **研究目标**：总体目标一句话，具体目标3-5条可量化\n5. **创新点**：2-3个，按"现有不足→我们的新思路"表述\n6. **研究方案**：技术路线图+研究方法+实施步骤\n7. **预期成果**：论文/专利/原型系统等具体成果\n8. **进度安排**：按月分解任务\n9. **团队分工**：每人负责模块明确\n\n💡 点击左侧"申报书生成器"可使用分步向导自动生成。`;
}

function literatureAdvice(question, docs) {
  const relevantLit = docs.filter(d => d.type === 'literature').slice(0, 5);
  const knowledgeMatch = matchKnowledge(question);
  
  let response = '';
  if (knowledgeMatch.score > 0.05 && knowledgeMatch.match) {
    response += knowledgeMatch.match.answer + '\n\n';
  }
  
  if (relevantLit.length > 0) {
    response += `📚 **相关文献推荐：**\n\n`;
    for (const l of relevantLit) {
      response += `· ${l.title}\n  ${l.content.slice(0, 100)}...\n\n`;
    }
    response += `💡 点击左侧"文献检索"可查看更多文献并进行收藏管理。`;
  } else {
    response += `文献检索建议：\n1. 在知网、万方、IEEE、ACM等数据库用关键词搜索\n2. 关注近3年顶会顶刊论文\n3. 使用本应用的"文献检索"模块进行聚合搜索\n4. 做选题查重时，搜索近2-3年是否有高度相似工作\n\n💡 点击左侧"文献检索"开始搜索。`;
  }
  
  return response;
}

function defenseAdvice(question, docs) {
  const knowledgeMatch = matchKnowledge(question);
  if (knowledgeMatch.score > 0.05 && knowledgeMatch.match) {
    return knowledgeMatch.match.answer;
  }
  return `答辩准备要点：\n\n1. **PPT制作**：15-20页为宜，每页一个核心观点，多用图表少用文字\n2. **演讲结构**：问题背景→技术方案→创新点→实现效果→总结展望\n3. **时间控制**：通常8-10分钟讲解+5分钟问答，提前演练3次以上\n4. **常见问题**：\n   - 你的创新点是什么？和XX方法有什么区别？\n   - 技术方案的可行性如何保证？\n   - 实验数据是否充分？\n   - 项目落地还需要什么条件？\n5. **答辩技巧**：自信但不自负，不会的问题诚实回答，展示思考过程`;
}

function teamAdvice(question, docs) {
  const knowledgeMatch = matchKnowledge(question);
  if (knowledgeMatch.score > 0.05 && knowledgeMatch.match) {
    return knowledgeMatch.match.answer;
  }
  return `团队组建建议：\n\n1. **人数**：3-5人为宜，确保有技术、设计、文档分工\n2. **互补性**：不同专业/技能背景搭配（如开发+设计+文案）\n3. **分工原则**：\n   - 技术负责人：核心算法/系统开发\n   - 产品/设计：UI/UX设计、需求分析\n   - 文档/答辩：申报书撰写、PPT制作\n   - 测试/数据：实验验证、数据收集\n4. **沟通机制**：每周固定例会，使用协作工具（飞书/钉钉）\n5. **冲突处理**：明确决策机制，重大问题投票或请导师裁决`;
}

function competitionAdvice(question, docs) {
  const relevantComp = docs.filter(d => d.type === 'competition').slice(0, 5);
  const knowledgeMatch = matchKnowledge(question);
  
  let response = '';
  if (knowledgeMatch.score > 0.05 && knowledgeMatch.match) {
    response += knowledgeMatch.match.answer + '\n\n';
  }
  
  if (relevantComp.length > 0) {
    response += `🏆 **相关竞赛信息：**\n\n`;
    for (const c of relevantComp) {
      response += `· **${c.title}**\n  ${c.content.slice(0, 100)}\n\n`;
    }
  } else {
    response += `主要科创竞赛：\n\n· **大创项目**（国家级/省级/校级）：每年3-5月申报，适合入门\n· **挑战杯**：两年一届，含金量高，适合成熟项目\n· **互联网+**：每年5-6月，侧重商业化和应用\n· **数模竞赛**：9月，3天限时解题\n· **蓝桥杯/软件杯**：编程/软件类专项竞赛\n\n选择建议：入门选大创，成熟项目冲挑战杯/互联网+，技术强选蓝桥杯。`;
  }
  
  return response;
}

function innovationAdvice(question, docs) {
  const knowledgeMatch = matchKnowledge(question);
  if (knowledgeMatch.score > 0.05 && knowledgeMatch.match) {
    return knowledgeMatch.match.answer;
  }
  return `创新方法指导：\n\n1. **TRIZ理论**：40个发明原理，如分割、抽取、局部质量等，系统化解决技术矛盾\n2. **设计思维**：共情→定义→构思→原型→测试，以用户为中心的创新流程\n3. **SCAMPER**：替代、合并、调整、修改、另作他用、消除、重组\n4. **组合创新**：A领域方法+B领域问题=新方案（如区块链+学术存证）\n5. **逆向思维**：从反面思考问题，如不是"如何检测"而是"如何生成"\n\n💡 创新不一定是全新发明，新场景应用、新方法组合、新优化角度都是创新。`;
}

function majorAdvice(question, docs) {
  const relevantTopics = docs.filter(d => d.type === 'topic').slice(0, 3);
  const majorList = majors.map(m => m.name).join('、');
  
  let response = `我们支持以下专业方向的选题推荐：\n${majorList}\n\n`;
  
  if (relevantTopics.length > 0) {
    response += `**与你问题相关的课题：**\n\n`;
    for (const t of relevantTopics) {
      response += `· ${t.title}（${t.content.slice(0, 60)}...）\n`;
    }
    response += `\n💡 在"个人中心"设置你的专业和兴趣方向，可获得更精准的推荐。`;
  }
  
  return response;
}

function generalAdvice(question, docs) {
  const knowledgeMatch = matchKnowledge(question);
  
  if (knowledgeMatch.score > 0.08 && knowledgeMatch.match) {
    let response = knowledgeMatch.match.answer;
    const relevantTopics = docs.filter(d => d.type === 'topic').slice(0, 3);
    if (relevantTopics.length > 0) {
      response += '\n\n**相关课题推荐：**\n';
      for (const t of relevantTopics) {
        response += `· ${t.title}\n`;
      }
    }
    return response;
  }
  
  if (docs.length > 0) {
    let response = `根据你的问题，我找到了以下相关信息：\n\n`;
    for (const d of docs.slice(0, 3)) {
      response += `**[${d.type}] ${d.title}**\n${d.content.slice(0, 150)}...\n\n`;
    }
    response += `💡 你可以尝试更具体的问题，或点击快捷问题按钮获取针对性建议。`;
    return response;
  }
  
  return `我可以帮你解决以下方面的问题：\n\n🎯 **选题方法**：如何找选题、判断价值、避免重复\n📝 **申报书写作**：各部分写法、创新点提炼\n📚 **文献检索**：检索方法、查重分析\n🏆 **竞赛选择**：各竞赛区别、含金量\n👥 **团队组建**：分工、协作、冲突处理\n🎤 **答辩准备**：PPT制作、常见问题\n💡 **创新方法**：TRIZ、设计思维\n📋 **政策查询**：大创、挑战杯、创业补贴、专利资助等\n🖼 **图片搜索**：为商业计划书、申报书查找配图\n\n请选择一个方向提问，或直接输入你的问题。`;
}

function policyAdvice(question, docs) {
  const relevantPolicies = docs.filter(d => d.type === 'policy').slice(0, 5);
  const knowledgeMatch = matchKnowledge(question);
  
  let response = '';
  if (knowledgeMatch.score > 0.05 && knowledgeMatch.match) {
    response += knowledgeMatch.match.answer + '\n\n';
  }
  
  if (relevantPolicies.length > 0) {
    response += `📋 **相关政策信息：**\n\n`;
    for (const p of relevantPolicies) {
      response += `· **${p.title}**\n  ${p.content.slice(0, 120)}...\n\n`;
    }
    response += `💡 提示：在"政策检索"页面可查看完整政策详情和申报指南。`;
  } else {
    const allPolicies = policies.slice(0, 5);
    response += `📋 **常见科创政策：**\n\n`;
    for (const p of allPolicies) {
      response += `· **${p.title}**\n  ${p.content.slice(0, 80)}...\n\n`;
    }
    response += `💡 提示：在"政策检索"页面可查看更多政策详情，或告诉我你关心的具体政策类型（如大创、挑战杯、创业补贴等）。`;
  }
  
  return response;
}

async function imageAdvice(question, docs) {
  const keywords = question.replace(/图片|配图|插图|找图|搜图|image|图库|帮忙|查找|一下|的|吗|呢/g, '').trim() || 'technology';
  const images = await searchImages(keywords, 6);

  let response = `🖼 **为你生成与「${keywords}」相关的配图：**\n\n`;
  response += `共 ${images.length} 张示意图，可在下方预览。\n\n`;
  response += `💡 这些是程序生成的配色卡片图，用于预览排版。正式提交请替换为项目真实照片。\n`;
  response += `在申报书生成器中，点击「🖼 配图」按钮可搜索并插入图片到文档中。`;

  return { content: response, images, sources: [], toolsUsed: ['search_image'] };
}

export async function offlineAnswer(question, userProfile) {
  const docs = retrieve(question, 8);
  const sources = formatSources(docs);
  
  let handler = 'generalAdvice';
  for (const { pattern, handler: h } of QUESTION_PATTERNS) {
    if (pattern.test(question)) {
      handler = h;
      break;
    }
  }
  
  let response;
  switch (handler) {
    case 'topicAdvice': response = topicAdvice(question, docs); break;
    case 'proposalAdvice': response = proposalAdvice(question, docs); break;
    case 'literatureAdvice': response = literatureAdvice(question, docs); break;
    case 'defenseAdvice': response = defenseAdvice(question, docs); break;
    case 'teamAdvice': response = teamAdvice(question, docs); break;
    case 'competitionAdvice': response = competitionAdvice(question, docs); break;
    case 'innovationAdvice': response = innovationAdvice(question, docs); break;
    case 'majorAdvice': response = majorAdvice(question, docs); break;
    case 'policyAdvice': response = policyAdvice(question, docs); break;
    case 'imageAdvice': response = await imageAdvice(question, docs); break;
    default: response = generalAdvice(question, docs);
  }
  
  if (typeof response === 'object' && response.images) {
    return response;
  }
  
  if (userProfile && userProfile.major && handler === 'topicAdvice') {
    const majorTopics = topics.filter(t => t.major === userProfile.major).slice(0, 3);
    if (majorTopics.length > 0) {
      response += `\n\n🎓 **结合你的专业（${userProfile.major}）推荐：**\n`;
      for (const t of majorTopics) {
        response += `· ${t.title}\n`;
      }
    }
  }
  
  return { content: response, sources, toolsUsed: ['offline_rag'] };
}

export function getOfflineStatus() {
  return {
    mode: 'offline',
    knowledgeCount: knowledgeBase.length,
    topicCount: topics.length,
    literatureCount: literatures.length,
    competitionCount: competitions.length,
    policyCount: policies.length,
  };
}