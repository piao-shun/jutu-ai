import fs from 'fs';

const fields = [
  { field: 'AI人工智能', kw: ['deep learning','transformer','llm'] },
  { field: '物联网IoT', kw: ['iot','edge computing','sensor'] },
  { field: '智能制造', kw: ['smart manufacturing','industry 4.0','digital twin'] },
];

let id = 682;
const entries = [];
const years = [2024, 2025, 2026];

for (let i = 0; i < 3; i++) {
  const f = fields[i];
  const year = years[i];
  const entry = `  { id: ${id}, title: 'Advanced ${f.field} Systems: Methods and Applications', authors: 'R. Davis, S. Martinez', venue: 'IEEE Transactions', year: ${year}, keywords: ${JSON.stringify(f.kw)}, abstract: 'This paper investigates advanced methods for ${f.field}. We propose a novel framework with rigorous theoretical analysis and comprehensive experiments. Results demonstrate significant improvements over existing approaches.', field: '${f.field}', citations: ${20+i}, language: 'en', doi: '10.${9100+i}/en.${year}' },`;
  entries.push(entry);
  id++;
}

fs.writeFileSync('new_lits4.txt', entries.join('\n') + '\n');
console.log('Generated', entries.length, 'entries');