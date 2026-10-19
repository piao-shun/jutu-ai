import { literatures } from '../src/data/literatures.js';
import { topics } from '../src/data/topics.js';
import { policies } from '../src/data/policies.js';
import { knowledgeBase, knowledgeCategories } from '../src/data/knowledge.js';
import { FIELDS, MAJORS } from '../src/data/vocab.js';
import { retrieve, buildContext } from '../src/services/rag.js';

console.log('=== 文献库 ===');
console.log('总量:', literatures.length);
const recent = literatures.filter(l => l.year >= 2024).length;
console.log('2024-26:', recent, `(${(recent/literatures.length*100).toFixed(1)}%)`);
const en = literatures.filter(l => l.language === 'en').length;
console.log('英文:', en, `(${(en/literatures.length*100).toFixed(1)}%)`);
const verified = literatures.filter(l => l.verified).length;
console.log('verified:true:', verified, '| verified:false:', literatures.length - verified);
const hasDoi = literatures.filter(l => l.doi !== null && l.doi !== undefined).length;
console.log('有DOI:', hasDoi, '(应为0，假DOI已清除)');
const badFields = literatures.filter(l => !FIELDS.includes(l.field));
console.log('非受控field:', badFields.length);

console.log('\n=== 课题库 ===');
console.log('总量:', topics.length);
const beginner = topics.filter(t => t.difficulty === '入门级').length;
console.log('入门级:', beginner, `(${(beginner/topics.length*100).toFixed(1)}%)`);
const badMajors = topics.filter(t => !MAJORS.includes(t.major));
console.log('非受控major:', badMajors.length);
const badTopicFields = topics.filter(t => t.fields.some(f => !FIELDS.includes(f)));
console.log('非受控fields:', badTopicFields.length);

console.log('\n=== 政策库 ===');
console.log('总量:', policies.length);
const byLevel = {};
policies.forEach(p => byLevel[p.level] = (byLevel[p.level]||0)+1);
console.log('按级别:', byLevel);
const hasSuperseded = policies.filter(p => p.supersededBy !== undefined);
console.log('有supersededBy字段:', hasSuperseded.length, '/', policies.length);
const validCategories = ['竞赛申报', '资金扶持', '教育培训', '成果转化', '就业创业'];
const badCat = policies.filter(p => !validCategories.includes(p.category));
console.log('非受控category:', badCat.length);

console.log('\n=== 知识库 ===');
console.log('总量:', knowledgeBase.length);
const bpCount = knowledgeBase.filter(k => k.category === '商业计划书').length;
console.log('商业计划书类:', bpCount, '(目标≥15)');
console.log('类别数:', knowledgeCategories.length, '含商业计划书:', knowledgeCategories.some(c => c.key === '商业计划书'));

console.log('\n=== RAG 检索测试 ===');
const r1 = retrieve('深度学习 图像分类', 3);
console.log('检索"深度学习 图像分类":', r1.length, '条结果, top1:', r1[0]?.title?.slice(0, 30), 'score:', r1[0]?.score?.toFixed(3));
const r2 = retrieve('商业计划书 SWOT分析', 3);
console.log('检索"商业计划书 SWOT分析":', r2.length, '条结果, top1:', r2[0]?.title?.slice(0, 30), 'score:', r2[0]?.score?.toFixed(3));
const r3 = retrieve('物联网 传感器', 3);
console.log('检索"物联网 传感器":', r3.length, '条结果, top1:', r3[0]?.title?.slice(0, 30), 'score:', r3[0]?.score?.toFixed(3));
const ctx = buildContext('深度学习 图像分类');
console.log('buildContext输出长度:', ctx.length, '含BP参考:', ctx.includes('商业计划书'));