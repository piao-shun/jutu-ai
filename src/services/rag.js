import { knowledgeBase, knowledgeCategories } from '../data/knowledge.js';
import { topics } from '../data/topics.js';
import { literatures } from '../data/literatures.js';
import { competitions } from '../data/competitions.js';
import { policies } from '../data/policies.js';
import { BP_STEPS, bpRubricDimensions } from '../data/bpTemplates.js';
import { tokenize, jaccardSimilarity, cosineSimilarityText, buildTfIdfIndex, tfIdfSimilarity } from '../utils/similarity.js';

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
  verified: !!l.verified && !!l.doi,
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
  updatedAt: p.updatedAt || `${p.year || 2023}-06-01`,
}));

const bpDocs = [
  ...BP_STEPS.map((step, i) => ({
    type: 'bp',
    id: `bp-step-${i}`,
    title: `BP步骤：${step.title}`,
    content: step.desc,
    searchText: `商业计划书 ${step.title} ${step.desc}`,
  })),
  ...bpRubricDimensions.map((dim) => ({
    type: 'bp',
    id: `bp-rubric-${dim.key}`,
    title: `BP评分维度：${dim.label}`,
    content: `${dim.desc} 权重：${Math.round(dim.weight * 100)}%`,
    searchText: `商业计划书 评分 ${dim.label} ${dim.desc}`,
  })),
  ...knowledgeBase.filter((k) => k.category === '商业计划书').map((k) => ({
    type: 'bp',
    id: `bp-knowledge-${k.id}`,
    title: k.question,
    content: k.answer,
    searchText: `商业计划书 ${k.question} ${k.answer}`,
  })),
];

const ALL_DOCS = [...knowledgeDocs, ...topicDocs, ...literatureDocs, ...competitionDocs, ...policyDocs, ...bpDocs];

const TF_IDF_INDEX = buildTfIdfIndex(ALL_DOCS);

export function getPolicyFreshness(updatedAt) {
  if (!updatedAt) return { status: 'unknown', yearsOld: null, weight: 1 };
  const updated = new Date(updatedAt);
  if (isNaN(updated.getTime())) return { status: 'unknown', yearsOld: null, weight: 1 };
  const yearsOld = (Date.now() - updated.getTime()) / (365.25 * 24 * 3600 * 1000);
  if (yearsOld <= 1) return { status: 'fresh', yearsOld, weight: 1 };
  if (yearsOld <= 3) return { status: 'aging', yearsOld, weight: 0.85 };
  return { status: 'stale', yearsOld, weight: 0.7 };
}

export function retrieve(query, topK = 5) {
  const { idf, docVectors } = TF_IDF_INDEX;

  const scored = ALL_DOCS.map((doc, i) => {
    const tfidfSim = tfIdfSimilarity(query, docVectors[i], idf);
    let score = tfidfSim;
    if (doc.type === 'policy') {
      const freshness = getPolicyFreshness(doc.updatedAt);
      score *= freshness.weight;
    }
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
    const verifiedLit = grouped.literature.filter((d) => d.verified);
    const unverifiedLit = grouped.literature.filter((d) => !d.verified);
    if (verifiedLit.length > 0) {
      context += '\n相关文献（已核实，含真实DOI）：\n';
      for (const d of verifiedLit.slice(0, 3)) {
        context += `- ${d.title}（${d.content.slice(0, 80)}...）\n`;
      }
    } else {
      context += '\n【提示】暂无已核实文献（含真实DOI），以下为待核实参考，仅供参考：\n';
    }
    if (unverifiedLit.length > 0 && verifiedLit.length === 0) {
      for (const d of unverifiedLit.slice(0, 3)) {
        context += `- ${d.title}（${d.content.slice(0, 80)}...）【待核实】\n`;
      }
    } else if (unverifiedLit.length > 0) {
      context += '\n以下文献待核实，仅供参考：\n';
      for (const d of unverifiedLit.slice(0, 2)) {
        context += `- ${d.title}（${d.content.slice(0, 80)}...）【待核实】\n`;
      }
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
      const freshness = getPolicyFreshness(d.updatedAt);
      const freshnessNote = freshness.status === 'stale' ? `【时效提醒：更新于${Math.round(freshness.yearsOld)}年前，建议核实最新政策】` : freshness.status === 'aging' ? `【更新于${Math.round(freshness.yearsOld)}年前】` : '';
      context += `- ${d.title}（${d.content.slice(0, 100)}...）${freshnessNote}\n`;
    }
  }

  if (grouped.bp) {
    context += '\n商业计划书参考：\n';
    for (const d of grouped.bp.slice(0, 3)) {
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
    ...(d.type === 'policy' ? { freshness: getPolicyFreshness(d.updatedAt).status } : {}),
  }));
}