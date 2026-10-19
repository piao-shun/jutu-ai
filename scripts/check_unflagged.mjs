import { literatures } from '../src/data/literatures.js';

const templateTitleRe = /的研究进展与方法|前沿技术研究与系统实现|Systems: Methods and Applications|的智能方法与系统研究|: A Comprehensive Study/;
const singleLetterAuthorRe = /[A-Z]\. [A-Z]/;
const numberedAuthorRe = /张\d+,|王\d+,|李\d+,|赵\d+,|刘\d+,|陈\d+,|杨\d+,|黄\d+,|周\d+,|吴\d+,|孙\d+,/;
const templateAbstractCnRe = /针对.*领域的关键问题，本文提出一种改进方法/;
const templateAbstractCnRe2 = /针对.*领域的关键技术问题，本文提出一种智能化解决方法/;
const templateAbstractEnRe = /This paper addresses the key challenges in/;
const templateAbstractEnRe2 = /This paper presents a comprehensive study on/;
const templateAbstractEnRe3 = /This paper investigates advanced methods for/;

const flaggedIds = new Set();
const unflaggedHighId = [];

for (const l of literatures) {
  let flagged = false;
  if (templateTitleRe.test(l.title || '')) flagged = true;
  if (singleLetterAuthorRe.test(l.authors || '')) flagged = true;
  if (numberedAuthorRe.test(l.authors || '')) flagged = true;
  if (templateAbstractCnRe.test(l.abstract || '')) flagged = true;
  if (templateAbstractCnRe2.test(l.abstract || '')) flagged = true;
  if (templateAbstractEnRe.test(l.abstract || '')) flagged = true;
  if (templateAbstractEnRe2.test(l.abstract || '')) flagged = true;
  if (templateAbstractEnRe3.test(l.abstract || '')) flagged = true;

  if (flagged) {
    flaggedIds.add(l.id);
  } else if (l.id >= 306) {
    unflaggedHighId.push(l);
  }
}

console.log('命中指纹的文献数:', flaggedIds.size);
console.log('未命中指纹但 id>=306 的文献数:', unflaggedHighId.length);
console.log('');
console.log('--- 未命中指纹的 id>=306 文献 ---');
unflaggedHighId.forEach(l => {
  console.log(`  id:${l.id} "${l.title?.slice(0, 50)}" — ${l.authors} — abstract:${l.abstract?.slice(0, 60)}`);
});