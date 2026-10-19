const fs = require('fs');
const content = fs.readFileSync('src/data/topics.js', 'utf8').split('\n');
const newTopics = fs.readFileSync('new_topics.txt', 'utf8').trim().split('\n');
let closeIdx = content.findIndex(l => l.trim() === '];');
const merged = [...content.slice(0, closeIdx), ...newTopics, ...content.slice(closeIdx)].join('\n');
fs.writeFileSync('src/data/topics.js', merged);
console.log('Merged', newTopics.length, 'topics. Total lines:', merged.split('\n').length);