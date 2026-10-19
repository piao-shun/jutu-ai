import { literatures } from '../src/data/literatures.js';
const v = literatures.filter(l => l.verified).length;
console.log('verified:true:', v, '/', literatures.length, `(${(v/literatures.length*100).toFixed(1)}%)`);