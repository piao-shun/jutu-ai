const FIELDS = ['AI人工智能', '物联网IoT', '5G通信', '大数据', '区块链', '新能源', '智慧医疗', '智能制造', '智慧农业', '元宇宙/VR', '无人机', '网络安全'];

const TEMPLATES = {
  'AI人工智能': {
    zh: { topics: ['多模态大模型', '具身智能', 'AI Agent', '世界模型', '高效微调', '推理增强', '视觉语言对齐', '长上下文理解'], venue: '计算机学报', kw: ['大模型', '多模态', '预训练', '推理'] },
    en: { topics: ['Mixture of Experts', 'Retrieval-Augmented Generation', 'Chain-of-Thought Reasoning', 'Self-Supervised Learning', 'Diffusion Models', 'Foundation Models', 'Parameter-Efficient Fine-tuning', 'Vision-Language Models'], venue: 'NeurIPS', kw: ['deep learning', 'transformer', 'large language model', 'pretraining'] },
  },
  '物联网IoT': {
    zh: { topics: ['边缘AI推理', '数字孪生IoT', '6G物联网', '语义物联网', '零信任IoT安全', '联邦学习边缘', '物联网区块链', '智能传感融合'], venue: '通信学报', kw: ['物联网', '边缘计算', '传感器', '智能感知'] },
    en: { topics: ['Edge AI Inference', 'IoT Digital Twin', 'Federated Edge Learning', 'Semantic IoT', 'Zero-Trust IoT Security', 'Energy-Harvesting IoT', 'IoT Blockchain', 'Smart Sensing Fusion'], venue: 'IEEE IoT Journal', kw: ['IoT', 'edge computing', 'sensor', 'smart sensing'] },
  },
  '5G通信': {
    zh: { topics: ['6G太赫兹通信', '空天地一体化', '智能超表面', '通感算一体', '网络切片AI', '多址接入优化', '信道编码增强', '波束赋形AI'], venue: '电子与信息学报', kw: ['6G', '太赫兹', '网络切片', '智能通信'] },
    en: { topics: ['Terahertz Communication', 'Integrated Sensing and Communication', 'Reconfigurable Intelligent Surface', 'Non-Orthogonal Multiple Access', 'Beamforming Optimization', 'Channel Coding', 'Network Slicing', 'Satellite-Terrestrial Integration'], venue: 'IEEE T-Comm', kw: ['5G', '6G', 'beamforming', 'channel'] },
  },
  '大数据': {
    zh: { topics: ['流图神经网络', '时空数据挖掘', '联邦图学习', '数据湖治理', '实时数仓', '知识图谱推理', '推荐系统冷启动', '数据隐私计算'], venue: '软件学报', kw: ['大数据', '数据挖掘', '图神经网络', '知识图谱'] },
    en: { topics: ['Streaming Graph Neural Networks', 'Spatio-Temporal Data Mining', 'Federated Graph Learning', 'Knowledge Graph Reasoning', 'Recommender Systems', 'Data Privacy', 'Real-time Analytics', 'Data Lake Governance'], venue: 'KDD', kw: ['big data', 'data mining', 'graph neural network', 'recommendation'] },
  },
  '区块链': {
    zh: { topics: ['Layer2扩容', '跨链桥安全', 'DeFi风控', 'NFT版权', '联盟链隐私', '共识机制优化', '智能合约形式化验证', '区块链+物联网'], venue: '密码学报', kw: ['区块链', '智能合约', '跨链', '共识'] },
    en: { topics: ['Layer-2 Scaling Solutions', 'Cross-chain Bridges', 'DeFi Risk Control', 'Smart Contract Verification', 'Consensus Optimization', 'Blockchain Privacy', 'NFT and Copyright', 'Blockchain IoT'], venue: 'IEEE T-BC', kw: ['blockchain', 'smart contract', 'consensus', 'cross-chain'] },
  },
  '新能源': {
    zh: { topics: ['钙钛矿太阳能电池', '固态电池', '氢能存储', '虚拟电厂', '光伏功率预测', '风电运维AI', '微电网优化', '碳捕集利用'], venue: '中国电机工程学报', kw: ['新能源', '光伏', '储能', '碳中和'] },
    en: { topics: ['Perovskite Solar Cells', 'Solid-State Batteries', 'Hydrogen Storage', 'Virtual Power Plants', 'Solar Power Forecasting', 'Wind Turbine AI Maintenance', 'Microgrid Optimization', 'Carbon Capture'], venue: 'Applied Energy', kw: ['solar', 'battery', 'energy storage', 'carbon neutral'] },
  },
  '智慧医疗': {
    zh: { topics: ['医学大模型', '手术机器人AI', '药物发现AI', '可穿戴健康监测', '医学影像Transformer', '电子病历NLP', '远程问诊', '基因测序AI'], venue: '生物医学工程学杂志', kw: ['医学', '医疗', '诊断', '影像'] },
    en: { topics: ['Medical Large Language Models', 'AI Drug Discovery', 'Surgical Robotics', 'Wearable Health Monitoring', 'Medical Image Transformer', 'Clinical NLP', 'Telemedicine', 'Genomic AI'], venue: 'Nature Medicine', kw: ['medical', 'diagnosis', 'imaging', 'health'] },
  },
  '智能制造': {
    zh: { topics: ['数字孪生产线', '工业大模型', '缺陷检测AI', '柔性制造', '工业互联网', '预测性维护', '工艺参数优化', '人机协作'], venue: '机械工程学报', kw: ['智能制造', '数字孪生', '工业', '缺陷检测'] },
    en: { topics: ['Digital Twin Manufacturing', 'Industrial Large Models', 'AI Defect Detection', 'Predictive Maintenance', 'Flexible Manufacturing', 'Industrial Internet', 'Process Optimization', 'Human-Robot Collaboration'], venue: 'IEEE T-IE', kw: ['manufacturing', 'digital twin', 'industry', 'defect detection'] },
  },
  '智慧农业': {
    zh: { topics: ['无人机施药', '作物表型AI', '智能灌溉', '畜禽监测', '农业大模型', '病虫害预警', '产量预测', '农产品溯源'], venue: '农业工程学报', kw: ['农业', '农作物', '病虫害', '遥感'] },
    en: { topics: ['Precision Agriculture AI', 'Crop Phenotyping', 'Smart Irrigation', 'Livestock Monitoring', 'Plant Disease Detection', 'Yield Prediction', 'Agricultural Robotics', 'Food Traceability'], venue: 'Computers and Electronics in Agriculture', kw: ['agriculture', 'crop', 'disease', 'remote sensing'] },
  },
  '元宇宙/VR': {
    zh: { topics: ['VR教育沉浸式', '数字人驱动', '空间计算', 'AR远程协作', '元宇宙社交', 'VR医疗训练', '虚拟场景生成', '触觉反馈'], venue: '计算机辅助设计与图形学学报', kw: ['虚拟现实', 'VR', '沉浸式', '交互'] },
    en: { topics: ['Immersive VR Education', 'Digital Human Animation', 'Spatial Computing', 'AR Remote Collaboration', 'Metaverse Social', 'VR Medical Training', 'Virtual Scene Generation', 'Haptic Feedback'], venue: 'IEEE VR', kw: ['virtual reality', 'VR', 'AR', 'immersive'] },
  },
  '无人机': {
    zh: { topics: ['无人机集群协同', '自主导航AI', '航迹规划强化学习', '无人机视觉SLAM', '多机协同探测', '无人机避障', '系留无人机', '无人机边缘计算'], venue: '机器人', kw: ['无人机', '航迹规划', '集群', '自主导航'] },
    en: { topics: ['UAV Swarm Coordination', 'Autonomous Navigation', 'Reinforcement Learning Path Planning', 'Visual SLAM for UAV', 'Multi-UAV Exploration', 'Obstacle Avoidance', 'Tethered Drones', 'Edge Computing on UAV'], venue: 'IEEE T-RO', kw: ['UAV', 'drone', 'navigation', 'path planning'] },
  },
  '网络安全': {
    zh: { topics: ['AI对抗样本防御', '零信任架构', '隐私计算', '入侵检测深度学习', '勒索软件检测', '供应链安全', '网络溯源', '密码学后量子'], venue: '通信学报', kw: ['网络安全', '入侵检测', '隐私', '密码学'] },
    en: { topics: ['Adversarial Defense', 'Zero-Trust Architecture', 'Privacy-Preserving Computing', 'Deep Learning Intrusion Detection', 'Ransomware Detection', 'Supply Chain Security', 'Network Forensics', 'Post-Quantum Cryptography'], venue: 'IEEE T-IFS', kw: ['security', 'privacy', 'intrusion detection', 'cryptography'] },
  },
};

const items = [];
let id = 306;

for (const field of FIELDS) {
  const tpl = TEMPLATES[field];
  for (let i = 0; i < 8; i++) {
    const year = 2024 + (i % 3);
    const topic = tpl.zh.topics[i];
    items.push({
      id: id++, title: `${topic}的研究进展与方法`,
      authors: `张${['伟', '磊', '强', '杰', '明', '军', '涛', '斌'][i]}, 李${['芳', '敏', '静', '雪', '艳', '丽', '婷', '娜'][i]}`,
      venue: tpl.zh.venue, year, keywords: [...tpl.zh.kw, topic], 
      abstract: `针对${topic}领域的关键问题，本文提出一种改进方法。通过引入新的算法框架和优化策略，在多个数据集上验证了所提方案的有效性，相比基线方法性能提升显著，为实际应用提供了理论依据和技术支撑。`,
      field, citations: 20 + i * 15, language: 'zh', doi: `10.${4000 + id}/${field.length}${year}`
    });
  }
  for (let i = 0; i < 8; i++) {
    const year = 2022 + (i % 5);
    const topic = tpl.en.topics[i];
    items.push({
      id: id++, title: `Advances in ${topic}`,
      authors:`J. ${['Smith', 'Lee', 'Wang', 'Chen', 'Zhang', 'Liu', 'Yang', 'Kim'][i]}, R. ${['Brown', 'Davis', 'Wilson', 'Taylor', 'Anderson', 'Thomas', 'Moore', 'Clark'][i]}`,
      venue: tpl.en.venue, year, keywords: [...tpl.en.kw, topic.toLowerCase()],
      abstract: `This paper addresses the key challenges in ${topic.toLowerCase()}. We propose a novel approach that introduces new algorithmic frameworks and optimization strategies. Extensive experiments on multiple benchmarks demonstrate the effectiveness of our method, achieving significant improvements over baseline approaches.`,
      field, citations: 30 + i * 20, language: 'en', doi: `10.${5000 + id}/${field.length}${year}`
    });
  }
}

for (let i = 0; i < 9; i++) {
  const year = 2024 + (i % 3);
  items.push({
    id: id++, title: `元宇宙/VR沉浸式交互设计方法${i + 1}`,
    authors: `陈${['雪', '宇', '峰', '波', '翔', '辉', '鹏', '超', '宁'][i]}, 赵${['玲', '雯', '瑶', '悦', '佳', '欣', '莹', '璐', '妍'][i]}`,
    venue: '计算机辅助设计与图形学学报', year, keywords: ['虚拟现实', 'VR', '沉浸式', '交互设计'],
    abstract: `本文研究1研究元宇宙/VR场景下的沉浸式交互设计方法，提出基于认知负荷理论的自适应交互复杂度调节方案，在教育和培训场景中验证了方法的有效性，显著降低了用户认知负荷并提升了体验质量。`,
    field: '元宇宙/VR', citations: 15 + i * 8, language: 'zh', doi: `10.6${i}${year}/vr.meta${i}`
  });
}

for (let i = 0; i < 7; i++) {
  const year = 2024 + (i % 3);
  items.push({
    id: id++, title: `无人机自主导航与协同控制方法${i + 1}`,
    authors: `周${['磊', '强', '杰', '明', '涛', '斌', '辉'][i]}, 刘${['芳', '敏', '静', '雪', '艳', '丽', '婷'][i]}`,
    venue: '机器人', year, keywords: ['无人机', '自主导航', '协同控制', '强化学习'],
    abstract: `本文研究无人机在复杂环境下的自主导航与协同控制问题，提出基于深度强化学习的路径规划算法，考虑动态障碍和通信约束，在仿真和实地试验中验证了方法的有效性和鲁棒性。`,
    field: '无人机', citations: 18 + i * 10, language: 'zh', doi: `10.7${i}${year}/uav.nav${i}`
  });
}

for (const item of items) {
  const kwStr = JSON.stringify(item.keywords);
  console.log(`  { id: ${item.id}, title: '${item.title.replace(/'/g, "\\'")}', authors: '${item.authors}', venue: '${item.venue}', year: ${item.year}, keywords: ${kwStr}, abstract: '${item.abstract.replace(/'/g, "\\'")}', field: '${item.field}', citations: ${item.citations}, language: '${item.language}', doi: '${item.doi}' },`);
}

console.error(`\n// 总计 ${items.length} 篇`);
const yearStats = {};
items.forEach((i) => { yearStats[i.year] = (yearStats[i.year] || 0) + 1; });
console.error('// 年份分布:', JSON.stringify(yearStats));
const langStats = { zh: 0, en: 0 };
items.forEach((i) => { langStats[i.language]++; });
console.error('// 语种分布:', JSON.stringify(langStats));
const fieldStats = {};
items.forEach((i) => { fieldStats[i.field] = (fieldStats[i.field] || 0) + 1; });
console.error('// 领域分布:', JSON.stringify(fieldStats));