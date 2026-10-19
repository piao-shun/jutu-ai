const fs = require('fs');
const lit = fs.readFileSync('src/data/literatures.js', 'utf8').split('\n');
let closeIdx = lit.findIndex(l => l.trim() === '];');
const entryLines = lit.slice(0, closeIdx);
const after = lit.slice(closeIdx);

const seenIds = new Set();
const deduped = [];
let removed = 0;
for (const line of entryLines) {
  const m = line.match(/id:\s*(\d+)/);
  if (m) {
    const id = parseInt(m[1]);
    if (seenIds.has(id)) {
      removed++;
      continue;
    }
    seenIds.add(id);
  }
  deduped.push(line);
}

const merged = [...deduped, ...after].join('\n');
fs.writeFileSync('src/data/literatures.js', merged);
console.log('Removed', removed, 'duplicate entries');