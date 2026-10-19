const fs = require('fs');
const content = fs.readFileSync('src/data/literatures.js', 'utf8').split('\n');

const fakeIds = [315,331,347,363,379,395,411,427,443,459,475,491,658,659,660,661,662,663,664,665,666,667,668,669,670,671,672,673,674,675,676,677,678,679,680,681,682,683,684];
const fakeIdSet = new Set(fakeIds);

let closeIdx = content.findIndex(l => l.trim() === '];');
const entryLines = content.slice(0, closeIdx);
const after = content.slice(closeIdx);

const filtered = entryLines.filter(line => {
  const m = line.match(/id:\s*(\d+)/);
  if (m && fakeIdSet.has(parseInt(m[1]))) return false;
  return true;
});

const removed = entryLines.length - filtered.length;
const merged = [...filtered, ...after].join('\n');
fs.writeFileSync('src/data/literatures.js', merged);
console.log('Removed', removed, 'fake entries');