import { literatures } from '../src/data/literatures.js';

const fake = [];
const patterns = {
  numberedAuthor: /张\d+,|王\d+,|李\d+,|赵\d+,|刘\d+,|陈\d+,|杨\d+,|黄\d+,|周\d+,|吴\d+,|孙\d+,/,
  davisMartinez: /R\. Davis|S\. Martinez/,
  templateAbstract: /本文针对.*领域的关键技术问题，提出一种高效解决方法/,
  templateAbstractEn: /This paper investigates advanced methods for/,
  fakeDoi: /10\.9\d{3}\//,
};

for (const l of literatures) {
  const reasons = [];
  if (patterns.numberedAuthor.test(l.authors)) reasons.push('编号作者');
  if (patterns.davisMartinez.test(l.authors)) reasons.push('Davis/Martinez');
  if (patterns.templateAbstract.test(l.abstract || '')) reasons.push('模板摘要中文');
  if (patterns.templateAbstractEn.test(l.abstract || '')) reasons.push('模板摘要英文');
  if (l.doi && patterns.fakeDoi.test(l.doi)) reasons.push('假DOI');
  if (reasons.length > 0) fake.push({ id: l.id, title: l.title.slice(0, 40), authors: l.authors, reasons });
}

console.log('捏造文献总数:', fake.length);
fake.forEach(f => console.log(`  id:${f.id} [${f.reasons.join(',')}] ${f.title} — ${f.authors}`));