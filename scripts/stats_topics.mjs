import { topics } from '../src/data/topics.js';
const byDiff = {};
topics.forEach(t => byDiff[t.difficulty] = (byDiff[t.difficulty]||0)+1);
console.log('Total:', topics.length);
Object.entries(byDiff).forEach(([d,c]) => console.log(`${d}: ${c} (${(c/topics.length*100).toFixed(1)}%)`));
console.log('Target 入门级 ≥30%:', Math.ceil(topics.length * 0.3), 'needed, have', byDiff['入门级']||0);