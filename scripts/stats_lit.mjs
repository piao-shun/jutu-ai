import { literatures } from '../src/data/literatures.js';

const total = literatures.length;
const byYear = {};
const byField = {};
const byLang = {};
literatures.forEach(l => {
  byYear[l.year] = (byYear[l.year] || 0) + 1;
  byField[l.field] = (byField[l.field] || 0) + 1;
  byLang[l.language] = (byLang[l.language] || 0) + 1;
});

const recent = literatures.filter(l => l.year >= 2024).length;
const en = literatures.filter(l => l.language === 'en').length;

console.log('Total:', total);
console.log('2024-26:', recent, `(${(recent/total*100).toFixed(1)}%)`);
console.log('English:', en, `(${(en/total*100).toFixed(1)}%)`);
console.log('By language:', byLang);
console.log('By field:');
Object.entries(byField).sort((a,b) => b[1]-a[1]).forEach(([f,c]) => console.log(`  ${f}: ${c}`));
console.log('By year:');
Object.entries(byYear).sort((a,b) => a[0]-b[0]).forEach(([y,c]) => console.log(`  ${y}: ${c}`));