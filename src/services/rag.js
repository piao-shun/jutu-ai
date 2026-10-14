import { knowledgeBase, knowledgeCategories } from '../data/knowledge.js';
import { topics } from '../data/topics.js';
import { literatures } from '../data/literatures.js';
import { competitions } from '../data/competitions.js';
import { policies } from '../data/policies.js';
import { tokenize, jaccardSimilarity, cosineSimilarityText } from '../utils/similarity.js';

const knowledgeDocs = knowledgeBase.map((k) => ({
  type: 'knowledge',
  id: k.id,
  category: k.category,
  title: k.question,
  content: k.answer,
  searchText: k.question + ' ' + k.answer + ' ' + k.category,
}));

const topicDocs = topics.map((t) => ({
  type: 'topic',
  id: t.id,
  title: t.title,
  content: t.description + ' 创新点：' + t.innovations.join('、') + ' 所需技能：' + t.skills.join('、'),
  searchText: t.title + ' ' + t.description + ' ' + t.fields.join(' ') + ' ' + t.major + ' ' + t.innovations.join(' '),
}));

const literatureDocs = literatures.map((l) => ({
  type: 'literature',
  id: l.id,
  title: l.title,
  content: l.abstract,
  searchText: l.title + ' ' + l.abstract + ' ' + l.keywords.join(' ') + ' ' + l.authors + ' ' + l.field,
}));

const competitionDocs = competitions.map((c) => ({
  type: 'competition',
  id: c.id,
  title: c.shortName,
  content: c.intro + ' 级别：' + c.level + ' 难度：' + c.difficulty + ' 截止：' + c.deadline,
  searchText: c.shortName + ' ' + c.fullName + ' ' + c.intro + ' ' + c.level,
}));

const policyDocs = policies.map((p) => ({
  type: 'policy',
  id: p.id,
  title: p.title,
  content: p.summary + ' 要点：' + p.keyPoints.join('、') + ' 申报条件：' + p.eligibility + ' 资助：' + p.funding,
  searchText: p.title + ' ' + p.summary + ' ' + p.content + ' ' + p.tags.join(' ') + ' ' + p.category + ' ' + p.level + ' ' + p.issuer,
}));

const ALL_DOCS = [...knowledgeDocs, ...topicDocs, ...literatureDocs, ...competitionDocs, ...policyDocs];

export function retrieve(query, topK = 5) {
  const queryTokens = new Set(tokenize(query));

  const scored = ALL_DOCS.map((doc) => {
    const docTokens = new Set(tokenize(doc.searchText));
    const jaccard = jaccardSimilarity(queryTokens, docTokens);
    const cosine = cosineSimilarityText(query, doc.searchText);
    const score = jaccard * 0.4 + cosine * 0.6;
    return { ...doc, score };
  });

  return scored
    .filter((d) => d.score > 0.01)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export function buildContext(query) {
  const docs = retrieve(query, 5);
  if (docs.length === 0) return '';

  const grouped = {};
  for (const doc of docs) {
    if (!grouped[doc.type]) grouped[doc.type] = [];
    grouped[doc.type].push(doc);
  }

  let context = '\n\n【检索到的相关知识】\n';

  if (grouped.knowledge) {
    context += '\n常见问答：\n';
    for (const d of grouped.knowledge.slice(0, 3)) {
      context += `- Q: ${d.title}\n  A: ${d.content}\n`;
    }
  }

  if (grouped.topic) {
    context += '\n相关选题：\n';
    for (const d of grouped.topic.slice(0, 3)) {
      context += `- ${d.title}（${d.content.slice(0, 100)}...）\n`;
    }
  }

  if (grouped.literature) {
    context += '\n相关文献：\n';
    for (const d of grouped.literature.slice(0, 3)) {
      context += `- ${d.title}（${d.content.slice(0, 80)}...）\n`;
    }
  }

  if (grouped.competition) {
    context += '\n相关竞赛：\n';
    for (const d of grouped.competition.slice(0, 2)) {
      context += `- ${d.title}（${d.content.slice(0, 80)}...）\n`;
    }
  }

  if (grouped.policy) {
    context += '\n相关政策：\n';
    for (const d of grouped.policy.slice(0, 3)) {
      context += `- ${d.title}（${d.content.slice(0, 100)}...）\n`;
    }
  }

  return context;
}

export function formatSources(docs) {
  return docs.map((d) => ({
    type: d.type,
    title: d.title,
    relevance: Math.round(d.score * 100) + '%',
  }));
}