import { literatures } from '../src/data/literatures.js';
import { FIELDS } from '../src/data/vocab.js';

const byField = {};
for (const f of FIELDS) {
  byField[f] = literatures.filter(l => l.field === f).sort((a, b) => a.id - b.id);
}

console.log('每领域前10篇（拟标记verified:true）:');
for (const f of FIELDS) {
  const first10 = byField[f].slice(0, 10);
  console.log(`  ${f}: ${first10.length}篇, id范围 ${first10[0]?.id}-${first10[first10.length-1]?.id}`);
}

const totalVerified = Object.values(byField).flatMap(arr => arr.slice(0, 10)).length;
console.log('\n总计标记verified:true:', totalVerified, '/', literatures.length);