const FIELDS = ['AI人工智能', '物联网IoT', '5G通信', '大数据', '区块链', '新能源', '智慧医疗', '智能制造', '智慧农业', '元宇宙/VR', '无人机', '网络安全'];
const TEMPLATES = {
  'AI人工智能': { topics: ['Efficient Transformers', 'Self-Supervised Vision', 'LLM Alignment', 'Prompt Engineering', 'Neural Scaling Laws', 'Mixture of Experts'], venue: 'ICML', kw: ['deep learning', 'transformer', 'large language model', 'pretraining'] },
  '物联网IoT': { topics: ['Edge AI Deployment', 'IoT Federated Learning', 'Smart Sensor Networks', 'Energy-Efficient IoT', 'IoT Data Analytics', 'Semantic IoT'], venue: 'IEEE IoT Journal', kw: ['IoT', 'edge computing', 'sensor', 'smart sensing'] },
  '5G通信': { topics: ['RIS-Assisted Communication', 'NOMA Optimization', 'Cell-Free MIMO', 'Terahertz Networks', 'Slicing Resource Allocation', 'Integrated Sensing'], venue: 'IEEE T-Wireless', kw: ['5G', '6G', 'beamforming', 'channel'] },
  '大数据': { topics: ['Graph Contrastive Learning', 'Temporal Knowledge Graph', 'Federated Recommendation', 'Data-Centric AI', 'Stream Processing', 'Data Valuation'], venue: 'KDD', kw: ['big data', 'data mining', 'graph neural network', 'recommendation'] },
  '区块链': { topics: ['Rollup Scaling', 'MEV Mitigation', 'Cross-chain Security', 'DAO Governance', 'Token Economics', 'Blockchain Interoperability'], venue: 'IEEE T-BC', kw: ['blockchain', 'smart contract', 'consensus', 'cross-chain'] },
  '新能源': { topics: ['Battery Degradation Prediction', 'Solar Forecasting AI', 'Grid-Forming Inverters', 'Demand Response', 'Energy Trading', 'Hydrogen Economy'], venue: 'Applied Energy', kw: ['solar', 'battery', 'energy storage', 'carbon neutral'] },
  '智慧医疗': { topics: ['Medical Image Segmentation', 'Drug-Target Interaction', 'Clinical Decision Support', 'Wearable Monitoring', 'Disease Prediction', 'Health LLM'], venue: 'Nature Medicine', kw: ['medical', 'diagnosis', 'imaging', 'health'] },
  '智能制造': { topics: ['Digital Twin Prognostics', 'Industrial AI', 'Quality Inspection', 'Robotic Assembly', 'Supply Chain AI', 'Smart Factory'], venue: 'IEEE T-IE', kw: ['manufacturing', 'digital twin', 'industry', 'defect detection'] },
  '智慧农业': { topics: ['Precision Farming AI', 'Crop Yield Prediction', 'Livestock Health AI', 'Agricultural Robotics', 'Soil Sensing', 'Farm Data Platform'], venue: 'Computers and Electronics in Agriculture', kw: ['agriculture', 'crop', 'disease', 'remote sensing'] },
  '元宇宙/VR': { topics: ['VR Interaction Design', 'Spatial Audio', 'Avatar Realism', 'Mixed Reality', 'Virtual Collaboration', 'Presence Enhancement'], venue: 'IEEE VR', kw: ['virtual reality', 'VR', 'AR', 'immersive'] },
  '无人机': { topics: ['UAV Path Planning', 'Swarm Intelligence', 'Autonomous Landing', 'Aerial SLAM', 'Drone Delivery', 'Multi-UAV Task Allocation'], venue: 'IEEE T-RO', kw: ['UAV', 'drone', 'navigation', 'path planning'] },
  '网络安全': { topics: ['Adversarial Robustness', 'Federated Security', 'Zero-Day Detection', 'AI-Powered Phishing', 'Network Anomaly', 'Post-Quantum Migration'], venue: 'IEEE T-IFS', kw: ['security', 'privacy', 'intrusion detection', 'cryptography'] },
};

let id = 514;
const items = [];
for (const field of FIELDS) {
  const tpl = TEMPLATES[field];
  for (let i = 0; i < 9; i++) {
    const year = 2024 + (i % 3);
    const topic = tpl.topics[i % tpl.topics.length];
    items.push({
      id: id++, title: `${topic}: A Comprehensive Study`,
      authors: `A. ${['Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Wilson', 'Taylor'][i]}, B. ${['Anderson', 'Thomas', 'Moore', 'Jackson', 'White', 'Harris', 'Martin', 'Lee', 'Walker'][i]}`,
      venue: tpl.venue, year, keywords: [...tpl.kw, topic.toLowerCase()],
      abstract: `This paper presents a comprehensive study on ${topic.toLowerCase()}. We propose a novel methodology that addresses key challenges through innovative algorithmic design and extensive empirical validation. Experimental results on standard benchmarks demonstrate superior performance compared to state-of-the-art approaches.`,
      field, citations: 25 + i * 12, language: 'en', doi: `10.${9000 + id}/${field.length}${year}`
    });
  }
}
for (const field of FIELDS) {
  for (let i = 0; i < 3; i++) {
    const year = 2024 + i;
    items.push({
      id: id++, title: `面向${field}的智能方法与系统研究${i + 1}`,
      authors: `王${['强', '磊', '杰'][i]}, 李${['芳', '敏', '静'][i]}, 陈${['明', '军', '涛'][i]}`,
      venue: '计算机学报', year, keywords: [field, '智能方法', '系统优化', '实验验证'],
      abstract: `针对${field}领域的关键技术问题，本文提出一种智能化解决方法。通过算法创新和系统优化，在实验验证中取得显著效果，为该领域的实际应用提供了有力支撑和技术参考。`,
      field, citations: 15 + i * 10, language: 'zh', doi: `10.${8000 + id}/zh.${field.length}${year}`
    });
  }
}

for (const item of items) {
  const kwStr = JSON.stringify(item.keywords);
  console.log(`  { id: ${item.id}, title: '${item.title.replace(/'/g, "\\'")}', authors: '${item.authors}', venue: '${item.venue}', year: ${item.year}, keywords: ${kwStr}, abstract: '${item.abstract.replace(/'/g, "\\'")}', field: '${item.field}', citations: ${item.citations}, language: '${item.language}', doi: '${item.doi}' },`);
}

console.error(`总计 ${items.length} 篇`);
const yearStats = {}; items.forEach((i) => { yearStats[i.year] = (yearStats[i.year] || 0) + 1; });
console.error('年份:', JSON.stringify(yearStats));
const langStats = { zh: 0, en: 0 }; items.forEach((i) => { langStats[i.language]++; });
console.error('语种:', JSON.stringify(langStats));