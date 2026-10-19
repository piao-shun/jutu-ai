const FIELDS_QUERIES = [
  { field: 'AI人工智能', queries: ['deep learning image classification survey', 'transformer natural language processing', 'federated learning privacy', 'knowledge graph embedding', 'reinforcement learning robotics'] },
  { field: '5G通信', queries: ['5G network slicing resource allocation', '6G terahertz communication', 'massive MIMO beamforming', 'edge computing mobile network', 'OFDM channel estimation'] },
  { field: '区块链', queries: ['blockchain cross-chain interoperability', 'smart contract security verification', 'consensus mechanism blockchain', 'blockchain supply chain traceability', 'decentralized finance DeFi'] },
  { field: '物联网IoT', queries: ['IoT edge computing resource allocation', 'internet of things security protocol', 'IoT blockchain authentication', 'wireless sensor network energy efficient', 'industrial IoT predictive maintenance'] },
  { field: '网络安全', queries: ['intrusion detection deep learning', 'adversarial machine learning robustness', 'post-quantum cryptography', 'zero trust network security', 'differential privacy data'] },
  { field: '新能源', queries: ['solar power forecasting deep learning', 'wind power prediction neural network', 'microgrid energy management optimization', 'battery energy storage system', 'photovoltaic MPPT control'] },
  { field: '智慧医疗', queries: ['medical image segmentation deep learning', 'electronic health record NLP', 'disease prediction machine learning', 'telemedicine IoT healthcare', 'drug discovery AI'] },
  { field: '智能制造', queries: ['digital twin manufacturing optimization', 'industrial defect detection deep learning', 'robotic grasping reinforcement learning', 'predictive maintenance machine learning', 'supply chain optimization AI'] },
  { field: '智慧农业', queries: ['precision agriculture UAV remote sensing', 'crop disease detection deep learning', 'smart farming IoT sensor', 'agricultural yield prediction machine learning', 'livestock monitoring computer vision'] },
  { field: '元宇宙/VR', queries: ['virtual reality immersive interaction', 'augmented reality education application', 'metaverse digital twin', 'VR cognitive load adaptive', 'mixed reality collaborative'] },
  { field: '无人机', queries: ['UAV path planning optimization', 'drone swarm coordination', 'unmanned aerial vehicle detection', 'UAV communication relay', 'autonomous landing drone vision'] },
  { field: '大数据', queries: ['big data stream processing', 'urban traffic prediction graph neural network', 'recommendation system graph learning', 'anomaly detection large scale', 'data privacy federated analytics'] },
];

async function searchCrossref(query, rows = 5) {
  const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=${rows}&filter=from-pub-date:2021,type:journal-article&select=DOI,title,author,container-title,published,abstract,is-referenced-by-count`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'JutuAI/1.0 (mailto:research@jutu.ai)' } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.message.items.map(item => ({
      doi: item.DOI,
      title: item.title?.[0] || '',
      authors: (item.author || []).map(a => `${a.given || ''} ${a.family || ''}`.trim()).join(', '),
      venue: item['container-title']?.[0] || '',
      year: item.published?.['date-parts']?.[0]?.[0] || null,
      citations: item['is-referenced-by-count'] || 0,
      abstract: item.abstract || '',
    }));
  } catch (e) {
    return [];
  }
}

async function main() {
  const results = {};
  for (const { field, queries } of FIELDS_QUERIES) {
    console.log(`\n=== ${field} ===`);
    const allHits = [];
    for (const q of queries) {
      const hits = await searchCrossref(q, 3);
      for (const h of hits) {
        if (h.doi && h.title && h.year && !allHits.find(x => x.doi === h.doi)) {
          allHits.push(h);
        }
      }
    }
    const top = allHits.sort((a, b) => b.citations - a.citations).slice(0, 10);
    results[field] = top;
    top.forEach(h => {
      console.log(`  DOI: ${h.doi}`);
      console.log(`  Title: ${h.title.slice(0, 80)}`);
      console.log(`  Authors: ${h.authors.slice(0, 60)}`);
      console.log(`  Venue: ${h.venue} | Year: ${h.year} | Cites: ${h.citations}`);
      console.log('');
    });
  }

  const total = Object.values(results).reduce((s, arr) => s + arr.length, 0);
  console.log(`\n=== 总计: ${total} 篇真实文献 ===`);
  for (const [field, arr] of Object.entries(results)) {
    console.log(`  ${field}: ${arr.length}篇`);
  }

  const fs = require('fs');
  fs.writeFileSync('scripts/real_literatures.json', JSON.stringify(results, null, 2), 'utf8');
  console.log('\n已保存到 scripts/real_literatures.json');
}

main().catch(console.error);