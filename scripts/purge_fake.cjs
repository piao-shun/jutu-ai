const fs = require('fs');

const filePath = 'src/data/literatures.js';
const content = fs.readFileSync(filePath, 'utf8');

const lines = content.split('\n');

const keptLines = [];
const removedIds = [];
let inArray = false;
let skipEntry = false;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  if (line.includes('export const literatures = [')) {
    keptLines.push(line);
    inArray = true;
    continue;
  }

  if (inArray && line.startsWith('];')) {
    inArray = false;
    skipEntry = false;
    keptLines.push(line);
    continue;
  }

  if (inArray && line.trim().startsWith('{ id:')) {
    const idMatch = line.match(/\{ id:\s*(\d+)/);
    if (idMatch && parseInt(idMatch[1]) >= 306) {
      removedIds.push(parseInt(idMatch[1]));
      skipEntry = true;
      continue;
    }
    skipEntry = false;
  }

  if (inArray && skipEntry) {
    continue;
  }

  keptLines.push(line);
}

const newContent = keptLines.join('\n');
fs.writeFileSync(filePath, newContent, 'utf8');

console.log('删除条目数:', removedIds.length);
console.log('删除ID范围:', Math.min(...removedIds), '-', Math.max(...removedIds));
console.log('保留行数:', keptLines.length);