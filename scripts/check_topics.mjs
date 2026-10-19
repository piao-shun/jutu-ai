import { topics } from '../src/data/topics.js';
import { MAJORS, FIELDS } from '../src/data/vocab.js';

const badMajors = {};
const badFields = {};
topics.forEach(t => {
  if (!MAJORS.includes(t.major)) badMajors[t.major] = (badMajors[t.major]||0)+1;
  t.fields.forEach(f => {
    if (!FIELDS.includes(f)) badFields[f] = (badFields[f]||0)+1;
  });
});

console.log('Bad majors:');
Object.entries(badMajors).forEach(([m,c]) => console.log(`  "${m}": ${c}`));
console.log('Bad fields:');
Object.entries(badFields).forEach(([f,c]) => console.log(`  "${f}": ${c}`));