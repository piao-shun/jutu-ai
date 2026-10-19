import { literatures } from '../src/data/literatures.js';
import { FIELDS } from '../src/data/vocab.js';

const patterns = {
  templateTitle: /的研究进展与方法|前沿技术研究与系统实现|Systems: Methods and Applications|的智能方法与系统研究|: A Comprehensive Study/,
  numberedTitle: /方法\d+$/,
  singleLetterAuthor: /[A-Z]\. [A-Z]/,
  numberedAuthor: /张\d+,|王\d+,|李\d+,|赵\d+,|刘\d+,|陈\d+,|杨\d+,|黄\d+,|周\d+,|吴\d+,|孙\d+,/,
  templateAbstractCn1: /针对.*领域的关键问题，本文提出一种改进方法/,
  templateAbstractCn2: /针对.*领域的关键技术问题，本文提出一种智能化解决方法/,
  templateAbstractEn1: /This paper addresses the key challenges in/,
  templateAbstractEn2: /This paper presents a comprehensive study on/,
  templateAbstractEn3: /This paper investigates advanced methods for/,
  weirdAbstract: /本文研究\d+研究/,
};

const toDelete = [];
const toKeep = [];

for (const l of literatures) {
  let flagged = false;
  const reasons = [];

  if (patterns.templateTitle.test(l.title || '')) { flagged = true; reasons.push('模板标题'); }
  if (patterns.numberedTitle.test(l.title || '')) { flagged = true; reasons.push('编号标题'); }
  if (patterns.singleLetterAuthor.test(l.authors || '')) { flagged = true; reasons.push('单字母作者'); }
  if (patterns.numberedAuthor.test(l.authors || '')) { flagged = true; reasons.push('编号作者'); }
  if (patterns.templateAbstractCn1.test(l.abstract || '')) { flagged = true; reasons.push('模板摘要中文1'); }
  if (patterns.templateAbstractCn2.test(l.abstract || '')) { flagged = true; reasons.push('模板摘要中文2'); }
  if (patterns.templateAbstractEn1.test(l.abstract || '')) { flagged = true; reasons.push('模板摘要英文1'); }
  if (patterns.templateAbstractEn2.test(l.abstract || '')) { flagged = true; reasons.push('模板摘要英文2'); }
  if (patterns.templateAbstractEn3.test(l.abstract || '')) { flagged = true; reasons.push('模板摘要英文3'); }
  if (patterns.weirdAbstract.test(l.abstract || '')) { flagged = true; reasons.push('异常摘要'); }

  if (flagged) {
    toDelete.push({ id: l.id, title: l.title?.slice(0, 50), authors: l.authors, reasons });
  } else {
    toKeep.push(l);
  }
}

console.log('=== P0-1 清假统计 ===');
console.log('删除:', toDelete.length, '篇');
console.log('保留:', toKeep.length, '篇');
console.log('');

console.log('--- 保留文献领域分布 ---');
const fieldCounts = {};
for (const l of toKeep) {
  fieldCounts[l.field] = (fieldCounts[l.field] || 0) + 1;
}
for (const field of FIELDS) {
  console.log(`  ${field}: ${fieldCounts[field] || 0}篇`);
}

console.log('');
console.log('--- 保留文献年份分布 ---');
const yearCounts = {};
for (const l of toKeep) {
  yearCounts[l.year] = (yearCounts[l.year] || 0) + 1;
}
Object.keys(yearCounts).sort().forEach(y => {
  console.log(`  ${y}: ${yearCounts[y]}篇`);
});

console.log('');
console.log('--- 保留文献语言分布 ---');
const langCounts = {};
for (const l of toKeep) {
  langCounts[l.language || 'zh'] = (langCounts[l.language || 'zh'] || 0) + 1;
}
Object.entries(langCounts).forEach(([lang, count]) => {
  console.log(`  ${lang}: ${count}篇 (${(count/toKeep.length*100).toFixed(1)}%)`);
});

console.log('');
console.log('--- 删除文献ID范围 ---');
const deleteIds = toDelete.map(d => d.id);
console.log('  min:', Math.min(...deleteIds), 'max:', Math.max(...deleteIds));
console.log('  id<306的删除数:', deleteIds.filter(id => id < 306).length);
console.log('  id>=306的删除数:', deleteIds.filter(id => id >= 306).length);