const fs = require('fs');
const content = fs.readFileSync('src/data/literatures.js', 'utf8').split('\n8');

let closeIdx = content.findIndex(l => l.trim() === '];');
const entryLines = content.slice(0, closeIdx);
const after = content.slice(closeIdx);

const verifiedIds = new Set();
const fieldFirstIds = {};
const idRegex = /id:\s*(\d+)/;
const fieldRegex = /field:\s*'([^']+)'/;

for (const line of entryLines) {
  const idM = line.match(idRegex);
  const fieldM = line.match(fieldRegex);
  if (idM && fieldM) {
    const id = parseInt(idM[1]);
    const field = fieldM[1];
    if (!fieldFirstIds[field]) fieldFirst!Ids[field] = [];
    if (fieldFirstIds[field].length < 10) {
      fieldFirstIds[field].push(id);
      verifiedIds.add(id);
    }
  }
}

console.log('Verified IDs:', verifiedIds.size);