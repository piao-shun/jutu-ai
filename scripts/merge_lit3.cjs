const fs = require('fs');
const lit = fs.readFileSync('src/data/literatures.js', 'utf8').split('\n');
const newLits = fs.readFileSync('new_lits3.txt', 'utf8').trim().split('\n');
// Find the '];' line (0-indexed)
let closeIdx = lit.findIndex(l => l.trim() === '];');
const before = lit.slice(0, closeIdx);
const after = lit.slice(closeIdx);
const merged = [...before, ...newLits, ...after].join('\n');
fs.writeFileSync('src/data/literatures.js', merged);
console.log('Merged', newLits.length, 'entries. Total lines:', merged.split('\n').length);