import fs from 'fs';

const fields = [
  { field: 'AI人工智能', kw: ['深度学习','神经网络','大模型'] },
  { field: '物联网IoT', kw: ['物联网','边缘计算','传感器'] },
  { field: '智能制造', kw: ['智能制造','工业互联网','数字孪生'] },
  { field: '新能源', kw: ['新能源','储能','光伏'] },
  { field: '无人机', kw: ['无人机','自主导航','协同控制'] },
  { field: '智慧医疗', kw: ['智慧医疗','医学影像','辅助诊断'] },
  { field: '网络安全', kw: ['网络安全','入侵检测','零信任'] },
  { field: '5G通信', kw: ['5G','信道编码','波束赋形'] },
];

const venues = ['计算机学报', '电子学报', '通信学报', '自动化学报'];
let id = 658;
const entries = [];
const years = [2024, 2025, 2026];

for (let i = 0; i < 24; i++) {
  const f = fields[i % fields.length];
  const year = years[i % 3];
  const venue = venues[i % venues.length];
  const idx = Math.floor(i / 8) + 1;
  const entry = `  { id: ${id}, title: '${f.field}前沿技术研究与系统实现${idx}', authors: '张${i+1}, 王${i+1}, 李${i+1}', venue: '${venue}', year: ${year}, keywords: ${JSON.stringify(f.kw)}, abstract: '本文针对${f.field}领域的关键技术问题，提出一种高效解决方法。通过理论分析和实验验证，在多个数据集上取得优异表现，为实际应用提供技术支撑。', field: '${f.field}', citations: ${10+i}, language: 'zh', doi: '10.${9000+i}/zh.${year}' },`;
  entries.push(entry);
  id++;
}

fs.writeFileSync('new_lits3.txt', entries.join('\n') + '\n');
console.log('Generated', entries.length, 'entries');