const fs = require('fs');
const lit = fs.readFileSync('src/data/literatures.js', 'utf8').split('\n');
const newLits = fs.readFileSync('new_lits2.txt', 'utf8').trim().split('\n');
const before = lit.slice(0, 514);
const after = lit.slice(514);
const merged = [...before, ...newLits, ...after].join('\n');
fs.writeFileSync('src/data/literatures.js', merged);
console.log('Merged. New total lines:', merged.split('\n').length);
console.log('New entries added:', newLits.length);