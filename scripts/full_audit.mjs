import { literatures } from '../src/data/literatures.js';

const stats = {
  total: literatures.length,
  templateTitle: 0,
  singleLetterAuthor: 0,
  numberedAuthor: 0,
  uniqueDoiPrefix: 0,
  davisMartinez: 0,
  templateAbstract: 0,
  templateAbstractEn: 0,
  fakeDoi: 0,
  verifiedTrue: 0,
  verifiedFalse: 0,
};

const templateTitleRe = /的研究进展与方法|前沿技术研究与系统实现|Systems: Methods and Applications|的智能方法与系统研究|: A Comprehensive Study/;
const singleLetterAuthorRe = /[A-Z]\. [A-Z]/;
const numberedAuthorRe = /张\d+,|王\d+,|李\d+,|赵\d+,|刘\d+,|陈\d+,|杨\d+,|黄\d+,|周\d+,|吴\d+,|孙\d+,/;
const davisMartinezRe = /R\. Davis|S\. Martinez/;
const templateAbstractCnRe = /本文针对.*领域的关键技术问题，提出一种高效解决方法/;
const templateAbstractEnRe = /This paper investigates advanced methods for/;
const fakeDoiRe = /10\.9\d{3}\//;

const doiPrefixes = {};
const flaggedIds = new Set();

for (const l of literatures) {
  if (templateTitleRe.test(l.title || '')) { stats.templateTitle++; flaggedIds.add(l.id); }
  if (singleLetterAuthorRe.test(l.authors || '')) { stats.singleLetterAuthor++; flaggedIds.add(l.id); }
  if (numberedAuthorRe.test(l.authors || '')) { stats.numberedAuthor++; flaggedIds.add(l.id); }
  if (davisMartinezRe.test(l.authors || '')) { stats.davisMartinez++; flaggedIds.add(l.id); }
  if (templateAbstractCnRe.test(l.abstract || '')) { stats.templateAbstract++; flaggedIds.add(l.id); }
  if (templateAbstractEnRe.test(l.abstract || '')) { stats.templateAbstractEn++; flaggedIds.add(l.id); }
  if (l.doi && fakeDoiRe.test(l.doi)) { stats.fakeDoi++; flaggedIds.add(l.id); }

  if (l.doi) {
    const prefix = l.doi.replace(/^(10\.\d{4})\/.*/, '$1');
    if (!doiPrefixes[prefix]) doiPrefixes[prefix] = [];
    doiPrefixes[prefix].push(l.id);
  }

  if (l.verified === true) stats.verifiedTrue++;
  if (l.verified === false) stats.verifiedFalse++;
}

const uniquePrefixes = Object.entries(doiPrefixes).filter(([_, ids]) => ids.length === 1);
stats.uniqueDoiPrefix = uniquePrefixes.length;

console.log('=== 炬途文献库全面审计 ===');
console.log('总量:', stats.total);
console.log('verified:true:', stats.verifiedTrue);
console.log('verified:false:', stats.verifiedFalse);
console.log('');
console.log('--- 捏造指纹统计 ---');
console.log('模板标题:', stats.templateTitle);
console.log('单字母作者(A. B):', stats.singleLetterAuthor);
console.log('编号作者(张22):', stats.numberedAuthor);
console.log('Davis/Martinez:', stats.davisMartinez);
console.log('模板摘要(中文):', stats.templateAbstract);
console.log('模板摘要(英文):', stats.templateAbstractEn);
console.log('假DOI(10.9xxx):', stats.fakeDoi);
console.log('唯一DOI前缀数:', stats.uniqueDoiPrefix, '/', Object.keys(doiPrefixes).length, '个前缀');
console.log('');
console.log('命中任一指纹的文献数:', flaggedIds.size);
console.log('未命中指纹的文献数:', stats.total - flaggedIds.size);

console.log('');
console.log('--- DOI前缀分布(前20) ---');
const sortedPrefixes = Object.entries(doiPrefixes).sort((a, b) => b[1].length - a[1].length);
sortedPrefixes.slice(0, 20).forEach(([prefix, ids]) => {
  console.log(`  ${prefix}/ → ${ids.length}篇`);
});

console.log('');
console.log('--- 唯一前缀示例(前20) ---');
uniquePrefixes.slice(0, 20).forEach(([prefix, ids]) => {
  const lit = literatures.find(l => l.id === ids[0]);
  console.log(`  ${prefix}/ → id:${ids[0]} "${lit?.title?.slice(0, 40)}" authors:${lit?.authors}`);
});

console.log('');
console.log('--- 模板标题示例 ---');
const templateTitleLits = literatures.filter(l => templateTitleRe.test(l.title || ''));
templateTitleLits.slice(0, 10).forEach(l => {
  console.log(`  id:${l.id} "${l.title}" — ${l.authors}`);
});

console.log('');
console.log('--- 单字母作者示例 ---');
const singleLetterLits = literatures.filter(l => singleLetterAuthorRe.test(l.authors || ''));
singleLetterLits.slice(0, 10).forEach(l => {
  console.log(`  id:${l.id} "${l.title?.slice(0, 40)}" — ${l.authors}`);
});