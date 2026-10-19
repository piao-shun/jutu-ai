const fs = require('fs');
const content = fs.readFileSync('src/data/policies.js', 'utf8').split('\n');
const newPolicies = fs.readFileSync('new_policies.txt', 'utf8').trim().split('\n');
// Find the '];' line (0-indexed)
let closeIdx = content.findIndex(l => l.trim() === '];');
const merged = [...content.slice(0, closeIdx), ...newPolicies, ...content.slice(closeIdx)].join('\n');
fs.writeFileSync('src/data/policies.js', merged);
console.log('Merged', newPolicies.length, 'policy lines. Total lines:', merged.split('\n').length);