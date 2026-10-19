const fs = require('fs');
const lit = fs.readFileSync('src/data/literatures.js', 'utf8').split('\n');
const newLits = fs.readFileSync('new_lits4.txt', 'utf8').trim().split('\n');
let closeIdx = lit.findIndex(l => l.trim() === '];');
const merged = [...lit.slice(0, closeIdx), ...newLits, ...lit.slice(closeIdx)].join('\n');
fs.writeFileSync('src/data/literatures.js', merged);
console.log('Merged', newLits.length, 'entries from new_lits4.txt');