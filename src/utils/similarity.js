export function tokenize(text) {
  if (!text) return [];
  const cleaned = text.toLowerCase().replace(/[^\u4e00-\u9fa5a-z0-9\s]/g, ' ');
  const tokens = [];
  for (const part of cleaned.split(/\s+/)) {
    if (!part) continue;
    if (/[\u4e00-\u9fa5]/.test(part)) {
      for (let i = 0; i < part.length - 1; i++) {
        tokens.push(part.slice(i, i + 2));
      }
      if (part.length === 1) tokens.push(part);
    } else {
      tokens.push(part);
    }
  }
  return tokens;
}

export function jaccardSimilarity(setA, setB) {
  const a = new Set(setA);
  const b = new Set(setB);
  const intersection = [...a].filter((x) => b.has(x));
  const union = new Set([...a, ...b]);
  if (union.size === 0) return 0;
  return intersection.length / union.size;
}

export function cosineSimilarityText(textA, textB) {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const freqA = {};
  const freqB = {};
  tokensA.forEach((t) => (freqA[t] = (freqA[t] || 0) + 1));
  tokensB.forEach((t) => (freqB[t] = (freqB[t] || 0) + 1));

  const allTokens = new Set([...tokensA, ...tokensB]);
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  allTokens.forEach((t) => {
    const a = freqA[t] || 0;
    const b = freqB[t] || 0;
    dotProduct += a * b;
    normA += a * a;
    normB += b * b;
  });

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function calculateTopicSimilarity(title, keywords, literatures) {
  const inputText = title + ' ' + (keywords || []).join(' ');
  const inputTokens = new Set(tokenize(inputText));

  return literatures
    .map((lit) => {
      const litText = lit.title + ' ' + lit.abstract + ' ' + (lit.keywords || []).join(' ');
      const litTokens = new Set(tokenize(litText));
      const tokenSim = jaccardSimilarity(inputTokens, litTokens);
      const keywordOverlap = jaccardSimilarity(
        keywords || [],
        lit.keywords || []
      );
      const score = tokenSim * 0.4 + keywordOverlap * 0.6;
      return { ...lit, similarity: Math.round(score * 100) };
    })
    .sort((a, b) => b.similarity - a.similarity);
}

export function findSimilarTopics(title, keywords, topics) {
  const inputText = title + ' ' + (keywords || []).join(' ');
  return topics
    .map((t) => {
      const topicText = t.title + ' ' + t.description + ' ' + (t.skills || []).join(' ');
      const sim = cosineSimilarityText(inputText, topicText);
      return { ...t, similarity: Math.round(sim * 100) };
    })
    .sort((a, b) => b.similarity - a.similarity);
}
export function buildTfIdfIndex(documents) {
  const docTokens = documents.map((doc) => tokenize(doc.searchText || doc.content || ''));
  const df = {};
  docTokens.forEach((tokens) => {
    const seen = new Set(tokens);
    seen.forEach((t) => { df[t] = (df[t] || 0) + 1; });
  });
  const N = documents.length;
  const idf = {};
  Object.keys(df).forEach((t) => {
    idf[t] = Math.log((N + 1) / (df[t] + 1)) + 1;
  });
  const docVectors = docTokens.map((tokens) => {
    const tf = {};
    tokens.forEach((t) => { tf[t] = (tf[t] || 0) + 1; });
    const vec = {};
    let norm = 0;
    Object.keys(tf).forEach((t) => {
      const weight = tf[t] * (idf[t] || 1);
      vec[t] = weight;
      norm += weight * weight;
    });
    norm = Math.sqrt(norm);
    if (norm > 0) {
      Object.keys(vec).forEach((t) => { vec[t] /= norm; });
    }
    return vec;
  });
  return { idf, docVectors };
}

export function tfIdfSimilarity(queryText, docVector, idf) {
  const queryTokens = tokenize(queryText);
  if (queryTokens.length === 0) return 0;
  const tf = {};
  queryTokens.forEach((t) => { tf[t] = (tf[t] || 0) + 1; });
  const queryVec = {};
  let norm = 0;
  Object.keys(tf).forEach((t) => {
    const weight = tf[t] * (idf[t] || 1);
    queryVec[t] = weight;
    norm += weight * weight;
  });
  norm = Math.sqrt(norm);
  if (norm === 0) return 0;
  Object.keys(queryVec).forEach((t) => { queryVec[t] /= norm; });

  let dot = 0;
  Object.keys(queryVec).forEach((t) => {
    if (docVector[t]) dot += queryVec[t] * docVector[t];
  });
  return dot;
}
