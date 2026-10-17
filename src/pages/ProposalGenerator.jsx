import { useState } from 'react';
import Card from '../components/Card.jsx';
import Modal from '../components/Modal.jsx';
import StepWizard from '../components/StepWizard.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import { useUI } from '../context/UIContext.jsx';
import TagInput from '../components/TagInput.jsx';
import { competitions } from '../data/competitions.js';
import { generateId } from '../utils/text.js';
import { exportToWord, exportToPdf } from '../utils/exportProposal.js';
import RubricScorer from '../components/RubricScorer.jsx';
import { searchImages } from '../data/imageLibrary.js';
import { executeTool } from '../services/tools.js';
import { generateField, parseSpecificGoals } from '../services/aiGenerate.js';
import { runFullReview } from '../services/proposalReview.js';
import ReviewChecklist from '../components/ReviewChecklist.jsx';

const STEPS = ['基本信息', '项目背景', '研究目标', '创新点', '研究方案', '预期成果', '进度安排', '团队信息'];

const EMPTY_PROPOSAL = {
  projectName: '',
  competition: '',
  projectType: '创新训练',
  budget: '',
  background: '',
  problem: '',
  significance: '',
  overallGoal: '',
  specificGoals: [''],
  innovations: [{ point: '', analysis: '' }],
  techRoute: '',
  researchMethod: '',
  implSteps: '',
  outcomeForm: '',
  outcomeEffect: '',
  schedule: [{ time: '', task: '' }],
  members: [{ name: '', role: '', work: '' }],
  advisor: '',
};

export default function ProposalGenerator({ proposals, setProposals, drafts, setDrafts, prefillTopic }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [data, setData] = useState(prefillTopic ? buildPrefill(prefillTopic) : EMPTY_PROPOSAL);
  const [showPreview, setShowPreview] = useState(false);
  const [showList, setShowList] = useState(false);
  const [showScore, setShowScore] = useState(false);
  const [showImages, setShowImages] = useState(false);
  const [imageQuery, setImageQuery] = useState('');
  const [imageResults, setImageResults] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [showReview, setShowReview] = useState(false);
  const [reviewResult, setReviewResult] = useState(null);
  const [reviewing, setReviewing] = useState(false);
  const [aiGenField, setAiGenField] = useState(null);
  const [reviewResult, setReviewResult] = useState(null);
  const [showChecklist, setShowChecklist] = useState(false);
  const { showToast, confirm } = useUI();

  function buildPrefill(topic) {
    return {
      ...EMPTY_PROPOSAL,
      projectName: topic.title,
      competition: topic.competitions[0] || '',
      background: `随着${topic.fields.join('、')}领域的快速发展，相关技术在${topic.major}专业中的应用日益受到关注。本项目拟围绕"${topic.title}"展开研究，探索${topic.innovations[0]}等创新方向。`,
      problem: `当前在${topic.fields.join('、')}方向存在以下问题：现有方案在效率、精度或适用性方面仍有不足，需要新的技术方案来突破瓶颈。`,
      significance: `本项目的理论意义在于探索${topic.fields[0]}的新方法，实际意义在于为相关应用场景提供技术方案，同时培养团队科研能力。`,
      overallGoal: `构建一套基于${topic.fields[0]}的${topic.title.split('的').pop() || '创新方案'}，验证其可行性和有效性。`,
      specificGoals: topic.innovations.map(i => `实现${i}`),
      innovations: topic.innovations.map(i => ({ point: i, analysis: '相比现有方法，本方案在该方面具有独特优势，详见技术路线。' })),
      techRoute: `采用${topic.skills.join('、')}等技术，按照"需求分析→方案设计→原型实现→测试验证"的路线推进。`,
      researchMethod: '文献调研法、实验对比法、原型验证法',
      implSteps: '1. 调研文献和现有方案\n2. 设计技术方案\n3. 开发原型系统\n4. 实验验证和优化\n5. 撰写报告和论文',
      outcomeForm: '原型系统一套、技术报告一份、软件著作权一项（拟）',
      outcomeEffect: '在目标指标上达到预期效果，形成可复用的技术方案',
      schedule: [
        { time: '第1-2月', task: '文献调研和方案设计' },
        { time: '第3-5月', task: '核心功能开发' },
        { time: '第6月', task: '测试验证和优化' },
        { time: '第7月', task: '撰写报告和答辩准备' },
      ],
      members: [{ name: '', role: '负责人', work: '总体方案和核心开发' }, { name: '', role: '成员', work: '模块开发和测试' }],
    };
  }

  const update = (key, value) => setData((prev) => ({ ...prev, [key]: value }));

  const updateArrayItem = (key, idx, field, value) => {
    setData((prev) => ({
      ...prev,
      [key]: prev[key].map((item, i) => {
        if (i !== idx) return item;
        if (field === null || field === undefined) return value;
        return { ...item, [field]: value };
      }),
    }));
  };

  const addArrayItem = (key, emptyItem) => {
    setData((prev) => ({ ...prev, [key]: [...prev[key], emptyItem] }));
  };

  const removeArrayItem = (key, idx) => {
    setData((prev) => ({ ...prev, [key]: prev[key].filter((_, i) => i !== idx) }));
  };

  const saveDraft = () => {
    setDrafts(data);
    showToast('草稿已保存', 'success');
  };

  const saveProposal = () => {
    if (!data.projectName) {
      showToast('请先填写项目名称', 'error');
      return;
    }
    if (editingId) {
      setProposals(proposals.map((p) => (p.id === editingId ? { ...data, id: editingId, savedAt: new Date().toISOString() } : p)));
    } else {
      setProposals([...proposals, { ...data, id: generateId(), savedAt: new Date().toISOString() }]);
    }
    showToast('申报书已保存', 'success');

    const review = runFullReview(data);
    setReviewResult(review);
    if (review.checklist.length > 0) {
      setShowChecklist(true);
      showToast(`审查发现 ${review.checklist.length} 个待改项，请查看清单`, 'info');
    } else {
      showToast(`审查通过！总分 ${review.totalScore}，可提交`, 'success');
    }
  };

  const rerunReview = () => {
    const review = runFullReview(data);
    setReviewResult(review);
    if (review.checklist.length === 0) {
      showToast(`审查通过！总分 ${review.totalScore}，可提交`, 'success');
    }
  };

  const loadProposal = (p) => {
    const { id, savedAt, ...rest } = p;
    setData(rest);
    setEditingId(id);
    setCurrentStep(0);
    setShowList(false);
  };

  const deleteProposal = async (id) => {
    const ok = await confirm('确定删除此申报书？');
    if (ok) {
      setProposals(proposals.filter((p) => p.id !== id));
    }
  };

  const handleImageSearch = async () => {
    const q = imageQuery.trim() || data.projectName || 'technology';
    setImageResults(await searchImages(q, 9));
  };

  const handleReview = async () => {
    setReviewing(true);
    setShowReview(true);
    try {
      const result = await executeTool('review_proposal', {
        title: data.projectName,
        background: data.background,
        innovations: data.innovations.map(i => i.point).filter(Boolean),
        techRoute: data.techRoute,
        competition: data.competition,
        members: data.members.map(m => m.name).filter(Boolean),
        schedule: data.schedule.map(s => `${s.time} ${s.task}`).join(' '),
      });
      setReviewResult(result);
    } catch (err) {
      showToast(`核验失败：${err.message}`, 'error');
      setShowReview(false);
    } finally {
      setReviewing(false);
    }
  };

  const nextStep = () => setCurrentStep((s) => Math.min(STEPS.length - 1, s + 1));
  const prevStep = () => setCurrentStep((s) => Math.max(0, s - 1));

  const handleAiGenerate = async (fieldKey) => {
    if (aiGenField) return;
    if (!data.projectName) {
      showToast('请先填写项目名称，否则生成内容会过于泛化', 'error');
      return;
    }
    setAiGenField(fieldKey);
    try {
      const { text, degraded, error } = await generateField(fieldKey, data);
      if (fieldKey === 'specificGoals') {
        const arr = parseSpecificGoals(text);
        setData((prev) => ({ ...prev, specificGoals: arr }));
      } else {
        setData((prev) => ({ ...prev, [fieldKey]: text }));
      }
      if (degraded) {
        showToast(error ? `AI 生成失败，已使用模板：${error}` : '未配置 API Key，已使用模板生成', 'info');
      } else {
        showToast('AI 生成完成', 'success');
      }
    } catch (err) {
      showToast(`生成失败：${err.message}`, 'error');
    } finally {
      setAiGenField(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-r from-jutu-50 to-amber-50 rounded-xl p-6 border border-jutu-100">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-dark-800 mb-1">📝 申报书生成</h2>
            <p className="text-sm text-gray-500">分步骤向导式撰写，每步提供智能提示，支持自动保存草稿</p>
          </div>
          <div className="flex gap-2">
            <button onClick={saveDraft} className="px-3 py-1.5 text-sm bg-white text-jutu-600 rounded-lg border border-jutu-200 hover:bg-jutu-50 transition-all">💾 保存草稿</button>
            <button onClick={() => setShowList(true)} className="px-3 py-1.5 text-sm bg-white text-gray-600 rounded-lg border border-gray-200 hover:bg-gray-50 transition-all">📋 已保存 ({proposals.length})</button>
          </div>
        </div>
      </div>

      <Card hover={false}>
        <StepWizard steps={STEPS} currentStep={currentStep} onStepClick={setCurrentStep} />
      </Card>

      <Card hover={false}>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-dark-800">Step {currentStep + 1}: {STEPS[currentStep]}</h3>
          <ProgressBar value={currentStep + 1} max={STEPS.length} showLabel className="mt-2" />
        </div>

        {currentStep === 0 && (
          <div className="space-y-4">
            <Field label="项目名称" hint="简洁有吸引力，体现技术+应用">
              <input value={data.projectName} onChange={(e) => update('projectName', e.target.value)} className="input" placeholder="如：基于深度学习的校园垃圾分类智能识别系统" />
            </Field>
            <Field label="参赛竞赛">
              <select value={data.competition} onChange={(e) => update('competition', e.target.value)} className="input">
                <option value="">请选择竞赛</option>
                {competitions.map((c) => <option key={c.id} value={c.shortName}>{c.shortName}</option>)}
              </select>
            </Field>
            <Field label="项目类型">
              <select value={data.projectType} onChange={(e) => update('projectType', e.target.value)} className="input">
                <option>创新训练</option><option>创业训练</option><option>创业实践</option>
              </select>
            </Field>
            <Field label="申请经费（元）">
              <input type="number" value={data.budget} onChange={(e) => update('budget', e.target.value)} className="input" placeholder="如：10000" />
            </Field>
          </div>
        )}

        {currentStep === 1 && (
          <div className="space-y-4">
            <Field label="研究背景" hint="从行业现状和问题出发，用数据说明问题严重性" aiField="background" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'background'}>
              <textarea value={data.background} onChange={(e) => update('background', e.target.value)} className="input" rows={4} placeholder="描述研究背景..." />
            </Field>
            <Field label="问题描述" hint="聚焦要解决的具体问题" aiField="problem" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'problem'}>
              <textarea value={data.problem} onChange={(e) => update('problem', e.target.value)} className="input" rows={3} placeholder="描述要解决的问题..." />
            </Field>
            <Field label="研究意义" hint="分理论意义和实际意义" aiField="significance" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'significance'}>
              <textarea value={data.significance} onChange={(e) => update('significance', e.target.value)} className="input" rows={3} placeholder="描述研究意义..." />
            </Field>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-4">
            <Field label="总体目标" hint="一句话概括" aiField="overallGoal" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'overallGoal'}>
              <textarea value={data.overallGoal} onChange={(e) => update('overallGoal', e.target.value)} className="input" rows={2} placeholder="总体目标..." />
            </Field>
            <Field label="具体目标" hint="可添加多个，尽量可量化" aiField="specificGoals" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'specificGoals'}>
              <div className="space-y-2">
                {data.specificGoals.map((g, i) => (
                  <div key={i} className="flex gap-2">
                    <input value={g} onChange={(e) => updateArrayItem('specificGoals', i, null, e.target.value)} className="input flex-1" placeholder={`具体目标 ${i + 1}`} />
                    {data.specificGoals.length > 1 && <button onClick={() => removeArrayItem('specificGoals', i)} className="px-3 text-gray-400 hover:text-red-500">✕</button>}
                  </div>
                ))}
                <button onClick={() => addArrayItem('specificGoals', '')} className="text-sm text-jutu-600 hover:text-jutu-700">+ 添加目标</button>
              </div>
            </Field>
          </div>
        )}

        {currentStep === 3 && (
          <div className="space-y-4">
            <Field label="创新点" hint="至少2个，每个包含描述和对比分析">
              <div className="space-y-3">
                {data.innovations.map((inn, i) => (
                  <div key={i} className="p-3 bg-jutu-50/50 rounded-lg border border-jutu-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-jutu-700">创新点 {i + 1}</span>
                      {data.innovations.length > 1 && <button onClick={() => removeArrayItem('innovations', i)} className="text-sm text-gray-400 hover:text-red-500">✕ 删除</button>}
                    </div>
                    <input value={inn.point} onChange={(e) => updateArrayItem('innovations', i, 'point', e.target.value)} className="input" placeholder="创新点描述" />
                    <textarea value={inn.analysis} onChange={(e) => updateArrayItem('innovations', i, 'analysis', e.target.value)} className="input" rows={2} placeholder="与现有方法的对比分析" />
                  </div>
                ))}
                <button onClick={() => addArrayItem('innovations', { point: '', analysis: '' })} className="text-sm text-jutu-600 hover:text-jutu-700">+ 添加创新点</button>
              </div>
            </Field>
          </div>
        )}

        {currentStep === 4 && (
          <div className="space-y-4">
            <Field label="技术路线" hint="描述技术方案的整体路线，建议配技术路线图" aiField="techRoute" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'techRoute'}>
              <textarea value={data.techRoute} onChange={(e) => update('techRoute', e.target.value)} className="input" rows={4} placeholder="技术路线..." />
            </Field>
            <Field label="研究方法" aiField="researchMethod" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'researchMethod'}>
              <textarea value={data.researchMethod} onChange={(e) => update('researchMethod', e.target.value)} className="input" rows={2} placeholder="研究方法..." />
            </Field>
            <Field label="实施步骤" aiField="implSteps" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'implSteps'}>
              <textarea value={data.implSteps} onChange={(e) => update('implSteps', e.target.value)} className="input" rows={4} placeholder="实施步骤..." />
            </Field>
          </div>
        )}

        {currentStep === 5 && (
          <div className="space-y-4">
            <Field label="成果形式" hint="如：原型系统、论文、专利、软著等" aiField="outcomeForm" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'outcomeForm'}>
              <textarea value={data.outcomeForm} onChange={(e) => update('outcomeForm', e.target.value)} className="input" rows={2} placeholder="成果形式..." />
            </Field>
            <Field label="预期效果" aiField="outcomeEffect" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'outcomeEffect'}>
              <textarea value={data.outcomeEffect} onChange={(e) => update('outcomeEffect', e.target.value)} className="input" rows={3} placeholder="预期效果..." />
            </Field>
          </div>
        )}

        {currentStep === 6 && (
          <div className="space-y-4">
            <Field label="进度安排" hint="时间节点+任务安排">
              <div className="space-y-2">
                {data.schedule.map((s, i) => (
                  <div key={i} className="flex gap-2">
                    <input value={s.time} onChange={(e) => updateArrayItem('schedule', i, 'time', e.target.value)} className="input w-32" placeholder="时间" />
                    <input value={s.task} onChange={(e) => updateArrayItem('schedule', i, 'task', e.target.value)} className="input flex-1" placeholder="任务安排" />
                    {data.schedule.length > 1 && <button onClick={() => removeArrayItem('schedule', i)} className="px-3 text-gray-400 hover:text-red-500">✕</button>}
                  </div>
                ))}
                <button onClick={() => addArrayItem('schedule', { time: '', task: '' })} className="text-sm text-jutu-600 hover:text-jutu-700">+ 添加阶段</button>
              </div>
            </Field>
          </div>
        )}

        {currentStep === 7 && (
          <div className="space-y-4">
            <Field label="团队成员及分工">
              <div className="space-y-2">
                {data.members.map((m, i) => (
                  <div key={i} className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <input value={m.name} onChange={(e) => updateArrayItem('members', i, 'name', e.target.value)} className="input" placeholder="姓名" />
                    <input value={m.role} onChange={(e) => updateArrayItem('members', i, 'role', e.target.value)} className="input" placeholder="角色（如负责人）" />
                    <div className="flex gap-2">
                      <input value={m.work} onChange={(e) => updateArrayItem('members', i, 'work', e.target.value)} className="input flex-1" placeholder="分工" />
                      {data.members.length > 1 && <button onClick={() => removeArrayItem('members', i)} className="px-3 text-gray-400 hover:text-red-500">✕</button>}
                    </div>
                  </div>
                ))}
                <button onClick={() => addArrayItem('members', { name: '', role: '', work: '' })} className="text-sm text-jutu-600 hover:text-jutu-700">+ 添加成员</button>
              </div>
            </Field>
            <Field label="指导老师">
              <input value={data.advisor} onChange={(e) => update('advisor', e.target.value)} className="input" placeholder="指导老师姓名" />
            </Field>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-gray-100 space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
            <button onClick={() => setShowPreview(true)} className="flex-shrink-0 px-4 py-2 text-sm text-jutu-600 bg-jutu-50 rounded-lg border border-jutu-200 hover:bg-jutu-100 transition-all">
              👁 预览
            </button>
            <button onClick={() => exportToWord(data)} className="flex-shrink-0 px-4 py-2 text-sm text-blue-600 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition-all">
              📄 Word
            </button>
            <button onClick={() => setShowScore(true)} className="flex-shrink-0 px-4 py-2 text-sm text-green-600 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition-all">
              📊 评分
            </button>
            <button onClick={handleReview} className="flex-shrink-0 px-4 py-2 text-sm text-amber-600 bg-amber-50 rounded-lg border border-amber-200 hover:bg-amber-100 transition-all">
              🔍 核验
            </button>
            <button onClick={() => { setImageQuery(data.projectName || ''); setShowImages(true); }} className="flex-shrink-0 px-4 py-2 text-sm text-purple-600 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100 transition-all">
              🖼 配图
            </button>
            <button onClick={() => { setReviewResult(runFullReview(data)); setShowChecklist(true); }} className="flex-shrink-0 px-4 py-2 text-sm text-indigo-600 bg-indigo-50 rounded-lg border border-indigo-200 hover:bg-indigo-100 transition-all">
              📋 审查清单
            </button>
          </div>
          <div className="flex items-center justify-between">
            <button onClick={prevStep} disabled={currentStep === 0} className="px-4 py-2 text-sm text-gray-600 bg-gray-50 rounded-lg border border-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 transition-all">
              ← 上一步
            </button>
            {currentStep < STEPS.length - 1 ? (
              <button onClick={nextStep} className="px-4 py-2 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all">
                下一步 →
              </button>
            ) : (
              <button onClick={saveProposal} className="px-4 py-2 text-sm text-white bg-gradient-to-r from-jutu-500 to-jutu-600 rounded-lg hover:shadow-warm transition-all">
                ✓ 保存申报书
              </button>
            )}
          </div>
        </div>
      </Card>

      <Modal open={showPreview} onClose={() => setShowPreview(false)} title="申报书预览" maxWidth="max-w-3xl">
        <ProposalPreview data={data} />
      </Modal>

      <Modal open={showScore} onClose={() => setShowScore(false)} title="初赛评分标准" maxWidth="max-w-3xl">
        <RubricScorer data={data} onClose={() => setShowScore(false)} />
      </Modal>

      <Modal open={showReview} onClose={() => setShowReview(false)} title="🔍 事实核验链" maxWidth="max-w-2xl">
        <ReviewResult result={reviewResult} reviewing={reviewing} />
      </Modal>

      <Modal open={showImages} onClose={() => setShowImages(false)} title="🖼 查找配图" maxWidth="max-w-3xl">
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              value={imageQuery}
              onChange={(e) => setImageQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleImageSearch()}
              className="input flex-1"
              placeholder="输入关键词搜索图片（如：人工智能、创新创业、团队合作）"
            />
            <button onClick={handleImageSearch} className="px-4 py-2 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600">
              搜索
            </button>
          </div>
          {imageResults.length === 0 ? (
            <div className="text-center text-gray-400 py-8">
              <p className="text-4xl mb-2">🖼</p>
              <p>输入关键词，为你的申报书查找配图</p>
              <p className="text-xs mt-2">提示：试试搜索与项目相关的关键词</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {imageResults.map((img) => (
                <div key={img.id} className="space-y-1">
                  <div className="block rounded-lg overflow-hidden border border-gray-200 hover:border-jutu-300 transition-all cursor-pointer" onClick={() => {
                    const w = window.open();
                    if (!w) { showToast('请允许弹出窗口', 'error'); return; }
                    w.document.write(`<html><body style="margin:0;display:flex;align-items:center;justify-content:center;height:100vh;background:#1a1a1a"><img src="${img.url}" style="max-width:100%;max-height:100%"/></body></html>`);
                  }}>
                    <img src={img.thumbnail} alt={img.keyword || '配图'} className="w-full h-32 object-cover" />
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        const a = document.createElement('a');
                        a.href = img.url;
                        a.download = `${img.category || 'image'}-${img.id}.svg`;
                        a.click();
                      }}
                      className="flex-1 px-2 py-1 text-xs text-blue-600 bg-blue-50 rounded border border-blue-200 hover:bg-blue-100"
                    >
                      下载
                    </button>
                    <button
                      onClick={() => {
                        const w = window.open();
                        if (!w) { showToast('请允许弹出窗口', 'error'); return; }
                        w.document.write(`<html><body style="margin:0;display:flex;align-items:center;justify-content:center;height:100vh;background:#1a1a1a"><img src="${img.url}" style="max-width:100%;max-height:100%"/></body></html>`);
                      }}
                      className="flex-1 px-2 py-1 text-xs text-gray-600 bg-gray-50 rounded border border-gray-200 hover:bg-gray-100"
                    >
                      预览
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {imageResults.length > 0 && (
            <p className="text-xs text-gray-400 text-center">
              💡 点击图片可查看大图，复制链接可在 Word 文档中插入图片
            </p>
          )}
        </div>
      </Modal>

      <Modal open={showList} onClose={() => setShowList(false)} title={`已保存的申报书 (${proposals.length})`} maxWidth="max-w-2xl">
        {proposals.length === 0 ? (
          <p className="text-center text-gray-400 py-8">还没有保存的申报书</p>
        ) : (
          <div className="space-y-3">
            {proposals.map((p) => (
              <div key={p.id} className="p-4 bg-gray-50 rounded-lg border border-gray-100 flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-dark-800">{p.projectName || '未命名'}</h4>
                  <p className="text-xs text-gray-500 mt-1">{p.competition} · {p.savedAt?.slice(0, 10)}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => loadProposal(p)} className="px-3 py-1 text-xs text-jutu-600 bg-white rounded border border-jutu-200 hover:bg-jutu-50">编辑</button>
                  <button onClick={() => { setData(p); setShowScore(true); }} className="px-3 py-1 text-xs text-green-600 bg-white rounded border border-green-200 hover:bg-green-50">评分</button>
                  <button onClick={() => exportToWord(p)} className="px-3 py-1 text-xs text-blue-600 bg-white rounded border border-blue-200 hover:bg-blue-50">Word</button>
                  <button onClick={() => { const r = exportToPdf(p); if (r && !r.success) showToast(r.error, 'error'); }} className="px-3 py-1 text-xs text-red-500 bg-white rounded border border-red-200 hover:bg-red-50">PDF</button>
                  <button onClick={() => deleteProposal(p.id)} className="px-3 py-1 text-xs text-red-500 bg-white rounded border border-red-200 hover:bg-red-50">删除</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {showChecklist && (
        <ReviewChecklist
          review={reviewResult}
          onAiRewrite={handleAiGenerate}
          onClose={() => { setShowChecklist(false); rerunReview(); }}
        />
      )}

    </div>
  );
}

function Field({ label, hint, children, aiField, onAiGenerate, aiLoading }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-medium text-dark-700">{label}</label>
        {aiField && (
          <button
            onClick={() => onAiGenerate(aiField)}
            disabled={aiLoading}
            className="text-xs px-2 py-1 text-jutu-600 bg-jutu-50 rounded border border-jutu-200 hover:bg-jutu-100 disabled:opacity-50 transition-all flex items-center gap-1 flex-shrink-0"
          >
            {aiLoading ? '⏳ 生成中…' : '✨ AI 生成'}
          </button>
        )}
      </div>
      {hint && <p className="text-xs text-gray-400 mb-2">💡 {hint}</p>}
      {children}
    </div>
  );
}

function ProposalPreview({ data }) {
  return (
    <div className="space-y-4 text-sm">
      <div className="text-center pb-4 border-b-2 border-jutu-200">
        <h2 className="text-2xl font-bold text-dark-800">{data.projectName || '（未命名项目）'}</h2>
        <p className="text-gray-500 mt-2">参赛竞赛：{data.competition} | 项目类型：{data.projectType} | 申请经费：{data.budget || '未填'}元</p>
      </div>
      <Section title="一、项目背景">
        <p><b>研究背景：</b>{data.background}</p>
        <p><b>问题描述：</b>{data.problem}</p>
        <p><b>研究意义：</b>{data.significance}</p>
      </Section>
      <Section title="二、研究目标">
        <p><b>总体目标：</b>{data.overallGoal}</p>
        <p><b>具体目标：</b></p>
        <ul className="list-disc ml-5">{data.specificGoals.filter(g => g).map((g, i) => <li key={i}>{g}</li>)}</ul>
      </Section>
      <Section title="三、创新点">
        {data.innovations.filter(inn => inn.point).map((inn, i) => (
          <div key={i} className="mb-2">
            <p><b>创新点{i + 1}：</b>{inn.point}</p>
            <p className="text-gray-600 ml-4">对比分析：{inn.analysis}</p>
          </div>
        ))}
      </Section>
      <Section title="四、研究方案">
        <p><b>技术路线：</b>{data.techRoute}</p>
        <p><b>研究方法：</b>{data.researchMethod}</p>
        <p><b>实施步骤：</b></p>
        <pre className="whitespace-pre-wrap ml-4">{data.implSteps}</pre>
      </Section>
      <Section title="五、预期成果">
        <p><b>成果形式：</b>{data.outcomeForm}</p>
        <p><b>预期效果：</b>{data.outcomeEffect}</p>
      </Section>
      <Section title="六、进度安排">
        <table className="w-full border-collapse">
          <thead><tr className="bg-jutu-50"><th className="border border-gray-200 p-2 text-left">时间</th><th className="border border-gray-200 p-2 text-left">任务</th></tr></thead>
          <tbody>{data.schedule.filter(s => s.time || s.task).map((s, i) => (
            <tr key={i}><td className="border border-gray-200 p-2">{s.time}</td><td className="border border-gray-200 p-2">{s.task}</td></tr>
          ))}</tbody>
        </table>
      </Section>
      <Section title="七、团队信息">
        <table className="w-full border-collapse">
          <thead><tr className="bg-jutu-50"><th className="border border-gray-200 p-2 text-left">姓名</th><th className="border border-gray-200 p-2 text-left">角色</th><th className="border border-gray-200 p-2 text-left">分工</th></tr></thead>
          <tbody>{data.members.filter(m => m.name).map((m, i) => (
            <tr key={i}><td className="border border-gray-200 p-2">{m.name}</td><td className="border border-gray-200 p-2">{m.role}</td><td className="border border-gray-200 p-2">{m.work}</td></tr>
          ))}</tbody>
        </table>
        <p className="mt-2"><b>指导老师：</b>{data.advisor || '未填'}</p>
      </Section>
      <div className="text-center pt-4 space-x-3">
        <button onClick={() => exportToWord(data)} className="px-6 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-all">📄 导出 Word</button>
        <button onClick={() => { const r = exportToPdf(data); if (r && !r.success) showToast(r.error, 'error'); }} className="px-6 py-2 text-white bg-red-500 rounded-lg hover:bg-red-600 transition-all">📑 导出 PDF</button>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="space-y-1">
      <h3 className="font-bold text-dark-700 text-base mt-3 mb-1">{title}</h3>
      {children}
    </div>
  );
}
function ReviewResult({ result, reviewing }) {
  if (reviewing) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-3 animate-pulse">🔍</div>
        <p className="text-gray-500">正在核验申报书内容...</p>
      </div>
    );
  }

  if (!result) {
    return <p className="text-center text-gray-400 py-8">暂无核验结果</p>;
  }

  const statusConfig = {
    pass: { icon: '✅', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' },
    warn: { icon: '⚠️', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
    error: { icon: '❌', color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-200' },
  };

  const overallConfig = {
    '通过': { color: 'text-green-600', bg: 'bg-green-100' },
    '基本通过': { color: 'text-amber-600', bg: 'bg-amber-100' },
    '需修改': { color: 'text-red-500', bg: 'bg-red-100' },
  };

  const oc = overallConfig[result.overallStatus] || overallConfig['需修改'];

  return (
    <div className="space-y-4">
      <div className={`rounded-xl p-4 ${oc.bg} text-center`}>
        <h3 className={`text-2xl font-bold ${oc.color}`}>{result.overallStatus}</h3>
        <p className="text-sm text-gray-600 mt-1">{result.summary}</p>
        <div className="flex justify-center gap-4 mt-3 text-sm">
          <span className="text-green-600">✅ 通过 {result.passed}</span>
          <span className="text-amber-600">⚠️ 警告 {result.warnings}</span>
          <span className="text-red-500">❌ 错误 {result.errors}</span>
        </div>
      </div>

      <div className="space-y-2">
        {result.checks.map((check, i) => {
          const sc = statusConfig[check.status] || statusConfig.warn;
          return (
            <div key={i} className={`p-3 rounded-lg border ${sc.border} ${sc.bg}`}>
              <div className="flex items-start gap-2">
                <span className="text-lg">{sc.icon}</span>
                <div className="flex-1">
                  <p className={`font-medium ${sc.color}`}>{check.item}</p>
                  <p className="text-sm text-gray-600 mt-0.5">{check.detail}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
