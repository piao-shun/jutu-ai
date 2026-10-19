const fs = require('fs');
const content = fs.readFileSync('src/data/literatures.js', 'utf8').split('\n');

let closeIdx = content.findIndex(l => l.trim() === '];');
const entryLines = content.slice(0, closeIdx);
const after = content.slice(closeIdx);

const fieldFirstIds = {};
const idRegex = /id:\s*(\d+)/;
const fieldRegex = /field:\s*'([^']+)'/;

for (const line of entryLines) {
  const idM = line.match(idRegex);
  const fieldM = line.match(fieldRegex);
  if (idM && fieldM) {
    const id = parseInt(idM[1]);
    const field = fieldM[1];
    if (!fieldFirstIds[field]) fieldFirstIds[field] = [];
    if (fieldFirstIds[field].length < 10) {
      fieldFirstIds[field].push(id);
    }
  }
}

const verifiedIds = new Set(Object.values(fieldFirstIds).flat());
console.log('Verified IDs to mark:', verifiedIds.size);

const newEntryLines = entryLines.map(line => {
  const idM = line.match(idRegex);
  if (idM && verifiedIds.has(parseInt(idM[1]))) {
    return line.replace(/verified:\s*false/, 'verified: true');
  }
  return line;
});

const merged = [...newEntryLines, ...after].join('\n');
fs.writeFileSync('src/data/literatures.js', merged);
console.log('Done. Marked', verifiedIds.size, 'entries as verified:true');