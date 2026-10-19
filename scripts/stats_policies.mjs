import { policies } from '../src/data/policies.js';

const byLevel = {};
policies.forEach(p => byLevel[p.level] = (byLevel[p.level]||0)+1);

console.log('Total policies:', policies.length);
console.log('By level:');
Object.entries(byLevel).forEach(([l,c]) => console.log(`  ${l}: ${c}`));

const sample = policies[0];
console.log('Sample policy keys:', Object.keys(sample));
console.log('Has supersededBy:', policies.some(p => p.supersededBy !== undefined));