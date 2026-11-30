import { useState } from 'react';
import Card from '../components/Card.jsx';
import Modal from '../components/Modal.jsx';
import StepWizard from '../components/StepWizard.jsx';
import { useUI } from '../context/UIContext.jsx';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { generateBPField } from '../services/aiGenerate.js';
import { exportToWord } from '../utils/exportProposal.js';
import { bpToMarkdown } from '../utils/exportMarkdown.js';
import RadarChart from '../components/charts/RadarChart.jsx';
import { generateId } from '../utils/text.js';
import { EMPTY_BP, BP_STEPS, bpRubricDimensions, templateGenerateBP, calculateBPScore } from '../data/bpTemplates.js';
import { reviewBP, formatBPForPreview } from '../services/bpReview.js';
import ReviewChecklist from '../components/ReviewChecklist.jsx';


export default function BusinessPlan() {
  // P0 修复 1：草稿持久化——data 从纯内存态改为 localStorage 草稿，
  // 切页/刷新不再丢失已填字段与 AI 生成内容。
  // 清空用深拷贝（JSON.parse(JSON.stringify(EMPTY_BP))）而非 reset()：
  // reset 会把嵌套数组指回共享常量，后续编辑有污染 EMPTY_BP 的风险。
  const [data, setData] = useLocalStorage('jutu_bp_draft', EMPTY_BP);
  const [currentStep, setCurrentStep] = useState(0);
  const [aiGenField, setAiGenField] = useState(null);
  const [showScore, setShowScore] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [plans, setPlans] = useLocalStorage('jutu_bp_plans', []);
  const [editingId, setEditingId] = useState(null);
  const [showList, setShowList] = useState(false);
  const [bpReviewResult, setBpReviewResult] = useState(null);
  const [showReview, setShowReview] = useState(false);
  const { showToast, confirm } = useUI();

  const update = (key, value) => setData((prev) => ({ ...prev, [key]: value }));

  // P0 修复 1：清空草稿需二次确认（手输确认词走 confirm 弹框）。
  // P0 体检尾巴 0-3：confirm 被用户取消/组件异常时不能变成未处理的 Promise 拒绝
  const handleClearDraft = async () => {
    let ok = false;
    try {
      ok = await confirm('确定清空当前草稿？已填内容将被清除且无法撤销。');
    } catch {
      return; // 取消或异常：静默返回，不清空
    }
    if (ok) {
      // 深拷贝 EMPTY_BP：避免 reset 共享嵌套数组引用污染常量
      setData(JSON.parse(JSON.stringify(EMPTY_BP)));
      showToast('草稿已清空', 'success');
    }
  };

  const handleAiGenerate = async (fieldKey) => {
    if (aiGenField) return;
    if (!data.projectName) {
      showToast('请先填写项目名称', 'error');
      return;
    }
    setAiGenField(fieldKey);
    try {
      const { text, degraded, error } = await generateBPField(fieldKey, data);
      if (fieldKey === 'swot') {
        setData((prev) => ({ ...prev, swot: text }));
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

  const savePlan = () => {
    if (!data.projectName) {
      showToast('请先填写项目名称', 'error');
      return;
    }
    if (editingId) {
      setPlans(plans.map((p) => (p.id === editingId ? { ...data, id: editingId, savedAt: new Date().toISOString() } : p)));
    } else {
      setPlans([...plans, { ...data, id: generateId(), savedAt: new Date().toISOString() }]);
      setEditingId(null);
    }
    // P0 修复 1：保存成功后清空草稿，避免下次进入还看到上一份已保存的内容
    setData(JSON.parse(JSON.stringify(EMPTY_BP)));
    const review = reviewBP(data);
    setBpReviewResult(review);
    if (review.errorCount > 0 || review.warnCount > 0) {
      setShowReview(true);
      showToast(`已保存。核验发现 ${review.errorCount} 个格式问题、${review.warnCount} 个改进项`, 'info');
    } else {
      showToast('已保存，格式核验全部通过 ✅', 'success');
    }
  };

  const runReview = () => {
    if (!data.projectName) {
      showToast('请先填写项目名称', 'error');
      return;
    }
    const review = reviewBP(data);
    setBpReviewResult(review);
    setShowReview(true);
  };


  const loadPlan = (p) => {
    const { id, savedAt, ...rest } = p;
    setData(rest);
    setEditingId(id);
    setCurrentStep(0);
    setShowList(false);
  };

  const deletePlan = async (p) => {
    if (await confirm(`确定删除"${p.projectName}"？`)) {
      setPlans(plans.filter((x) => x.id !== p.id));
      showToast('已删除', 'success');
    }
  };

  const nextStep = () => setCurrentStep((s) => Math.min(BP_STEPS.length - 1, s + 1));
  const prevStep = () => setCurrentStep((s) => Math.max(0, s - 1));

  const { scores, total } = calculateBPScore(data);

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-dark-800">📋 商业计划书生成器</h2>
            <p className="text-sm text-gray-400 mt-1">面向互联网+、挑战杯创业计划竞赛</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowList(true)} className="px-3 py-1.5 text-sm text-gray-600 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-all">
              📂 已保存 ({plans.length})
            </button>
            <button onClick={runReview} className="px-3 py-1.5 text-sm text-green-600 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition-all">
              ✅ 格式核验
            </button>
            <button onClick={savePlan} className="px-3 py-1.5 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all">
              💾 保存
            </button>
          </div>
        </div>

        <StepWizard steps={BP_STEPS.map((s) => s.title)} current={currentStep} onSelect={setCurrentStep} />

        <div className="flex items-center justify-between px-4 py-2 bg-amber-50/60 rounded-lg text-xs text-gray-400">
          <span>📝 草稿已自动保存（切页/刷新不丢失）</span>
          <button onClick={handleClearDraft} className="hover:text-red-500 transition-colors">清空草稿</button>
        </div>

        <div className="mt-6 space-y-4">
          {currentStep === 0 && (
            <div className="space-y-4">
              <Field label="项目名称">
                <input value={data.projectName} onChange={(e) => update('projectName', e.target.value)} className="input" placeholder="如：智慧校园垃圾分类系统" />
              </Field>
              <Field label="团队名称">
                <input value={data.teamName} onChange={(e) => update('teamName', e.target.value)} className="input" placeholder="如：绿色先锋队" />
              </Field>
              <Field label="参赛竞赛">
                <select value={data.competition} onChange={(e) => update('competition', e.target.value)} className="input">
                  <option>互联网+</option><option>挑战杯创业计划</option><option>大创项目</option>
                </select>
              </Field>
              <Field label="项目口号" hint="一句话概括项目价值">
                <input value={data.slogan} onChange={(e) => update('slogan', e.target.value)} className="input" placeholder="如：让分类更智能，让校园更绿色" />
              </Field>
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-4">
              <Field label="执行摘要" hint="一页纸概括：项目做什么+怎么赚钱+团队+融资需求" aiField="executiveSummary" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'executiveSummary'}>
                <textarea value={data.executiveSummary} onChange={(e) => update('executiveSummary', e.target.value)} className="input" rows={6} placeholder="项目概述..." />
              </Field>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <Field label="项目背景" aiField="background" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'background'}>
                <textarea value={data.background} onChange={(e) => update('background', e.target.value)} className="input" rows={4} placeholder="行业背景和痛点..." />
              </Field>

            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4">
              <Field label="产品描述" aiField="productDesc" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'productDesc'}>
                <textarea value={data.productDesc} onChange={(e) => update('productDesc', e.target.value)} className="input" rows={3} placeholder="产品是什么..." />
              </Field>
              <Field label="核心功能" aiField="coreFunction" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'coreFunction'}>
                <textarea value={data.coreFunction} onChange={(e) => update('coreFunction', e.target.value)} className="input" rows={3} placeholder="核心功能列表..." />
              </Field>
              <Field label="技术优势" aiField="techAdvantage" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'techAdvantage'}>
                <textarea value={data.techAdvantage} onChange={(e) => update('techAdvantage', e.target.value)} className="input" rows={3} placeholder="技术壁垒和优势..." />
              </Field>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-4">
              <Field label="市场规模" aiField="marketSize" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'marketSize'}>
                <textarea value={data.marketSize} onChange={(e) => update('marketSize', e.target.value)} className="input" rows={2} placeholder="市场容量和增长率..." />
              </Field>
              <Field label="目标用户" aiField="targetUsers" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'targetUsers'}>
                <textarea value={data.targetUsers} onChange={(e) => update('targetUsers', e.target.value)} className="input" rows={2} placeholder="目标用户画像..." />
              </Field>
              <Field label="竞品分析" aiField="competitor" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'competitor'}>
                <textarea value={data.competitor} onChange={(e) => update('competitor', e.target.value)} className="input" rows={3} placeholder="竞品对比..." />
              </Field>
              <Field label="SWOT分析" hint="优势/劣势/机会/威胁" aiField="swot" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'swot'}>
                <textarea value={data.swot} onChange={(e) => update('swot', e.target.value)} className="input" rows={4} placeholder="S:...\nW:...\nO:...\nT:..." />
              </Field>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-4">
              <Field label="商业模式" aiField="businessModel" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'businessModel'}>
                <textarea value={data.businessModel} onChange={(e) => update('businessModel', e.target.value)} className="input" rows={3} placeholder="商业模式..." />
              </Field>
              <Field label="盈利方式" aiField="revenueStream" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'revenueStream'}>
                <textarea value={data.revenueStream} onChange={(e) => update('revenueStream', e.target.value)} className="input" rows={2} placeholder="收入来源..." />
              </Field>
              <Field label="营销策略" aiField="marketingStrategy" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'marketingStrategy'}>
                <textarea value={data.marketingStrategy} onChange={(e) => update('marketingStrategy', e.target.value)} className="input" rows={3} placeholder="获客和推广策略..." />
              </Field>
            </div>
          )}

          {currentStep === 6 && (
            <div className="space-y-4">
              <Field label="团队简介" aiField="teamIntro" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'teamIntro'}>
                <textarea value={data.teamIntro} onChange={(e) => update('teamIntro', e.target.value)} className="input" rows={3} placeholder="团队成员和分工..." />
              </Field>
              <Field label="团队优势" aiField="teamAdvantage" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'teamAdvantage'}>
                <textarea value={data.teamAdvantage} onChange={(e) => update('teamAdvantage', e.target.value)} className="input" rows={2} placeholder="团队核心竞争力..." />
              </Field>
            </div>
          )}

          {currentStep === 7 && (
            <div className="space-y-4">
              <Field label="第一年预测" aiField="financialYear1" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'financialYear1'}>
                <textarea value={data.financialYear1} onChange={(e) => update('financialYear1', e.target.value)} className="input" rows={2} placeholder="收入/支出/净利润..." />
              </Field>
              <Field label="第三年预测" aiField="financialYear3" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'financialYear3'}>
                <textarea value={data.financialYear3} onChange={(e) => update('financialYear3', e.target.value)} className="input" rows={2} placeholder="收入/支出/净利润..." />
              </Field>
              <Field label="第五年预测" aiField="financialYear5" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'financialYear5'}>
                <textarea value={data.financialYear5} onChange={(e) => update('financialYear5', e.target.value)} className="input" rows={2} placeholder="收入/支出/净利润..." />
              </Field>
              <Field label="融资需求" aiField="fundingNeed" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'fundingNeed'}>
                <textarea value={data.fundingNeed} onChange={(e) => update('fundingNeed', e.target.value)} className="input" rows={2} placeholder="融资金额/出让股权/资金用途..." />
              </Field>
            </div>
          )}

          {currentStep === 8 && (
            <div className="space-y-4">
              <Field label="风险分析" aiField="riskAnalysis" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'riskAnalysis'}>
                <textarea value={data.riskAnalysis} onChange={(e) => update('riskAnalysis', e.target.value)} className="input" rows={3} placeholder="主要风险和应对措施..." />
              </Field>
              <Field label="社会价值" aiField="socialValue" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'socialValue'}>
                <textarea value={data.socialValue} onChange={(e) => update('socialValue', e.target.value)} className="input" rows={2} placeholder="社会效益..." />
              </Field>
              <Field label="个人成长" hint="互联网+评审重点（30%权重）" aiField="personalGrowth" onAiGenerate={handleAiGenerate} aiLoading={aiGenField === 'personalGrowth'}>
                <textarea value={data.personalGrowth} onChange={(e) => update('personalGrowth', e.target.value)} className="input" rows={3} placeholder="创业者个人成长..." />
              </Field>
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-gray-100 space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
            <button onClick={() => setShowPreview(true)} className="flex-shrink-0 px-4 py-2 text-sm text-jutu-600 bg-jutu-50 rounded-lg border border-jutu-200 hover:bg-jutu-100 transition-all">
              👁 预览
            </button>
            <button onClick={() => exportToWord(data)} className="flex-shrink-0 px-4 py-2 text-sm text-blue-600 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition-all">
              📄 Word
            </button>
            <button onClick={() => bpToMarkdown(data)} className="flex-shrink-0 px-4 py-2 text-sm text-green-600 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition-all">
              📝 Markdown
            </button>
            <button onClick={() => setShowScore(true)} className="flex-shrink-0 px-4 py-2 text-sm text-green-600 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition-all">
              📊 评分
            </button>
          </div>
          <div className="flex items-center justify-between">
            <button onClick={prevStep} disabled={currentStep === 0} className="px-4 py-2 text-sm text-gray-600 bg-gray-50 rounded-lg border border-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 transition-all">
              ← 上一步
            </button>
            <button onClick={nextStep} disabled={currentStep === BP_STEPS.length - 1} className="px-4 py-2 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 disabled:opacity-40 transition-all">
              下一步 →
            </button>
          </div>
        </div>
      </Card>

      <Modal open={showPreview} onClose={() => setShowPreview(false)} title="商业计划书预览" maxWidth="max-w-3xl">
        <div className="space-y-3 text-sm">
          <h3 className="text-lg font-bold text-center">{data.projectName || '未命名'}</h3>
          <p className="text-center text-gray-500">{data.slogan}</p>
          <pre className="whitespace-pre-wrap font-sans text-sm text-gray-600 leading-relaxed">{formatBPForPreview(data)}</pre>
        </div>
      </Modal>

      <Modal open={showScore} onClose={() => setShowScore(false)} title="互联网+ BP 评分" maxWidth="max-w-2xl">
        <BPScoreChart scores={scores} total={total} />
      </Modal>

      <Modal open={showReview} onClose={() => { setShowReview(false); }} title="✅ 商业计划书格式核验" maxWidth="max-w-3xl">
        {bpReviewResult && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-green-50 rounded-lg text-center">
                <div className="text-2xl font-bold text-green-600">{bpReviewResult.formatScore}</div>
                <div className="text-xs text-gray-500">格式合规分</div>
              </div>
              <div className="p-3 bg-red-50 rounded-lg text-center">
                <div className="text-2xl font-bold text-red-500">{bpReviewResult.errorCount}</div>
                <div className="text-xs text-gray-500">格式问题</div>
              </div>
              <div className="p-3 bg-amber-50 rounded-lg text-center">
                <div className="text-2xl font-bold text-amber-500">{bpReviewResult.warnCount}</div>
                <div className="text-xs text-gray-500">改进建议</div>
              </div>
            </div>
            {bpReviewResult.allPassed ? (
              <p className="text-center text-green-600 py-4">✅ 全部通过！商业计划书格式和内容符合标准。</p>
            ) : (
              <ReviewChecklist review={bpReviewResult} onAiRewrite={handleAiGenerate} onClose={() => setShowReview(false)} />
            )}
          </div>
        )}
      </Modal>

      <Modal open={showList} onClose={() => setShowList(false)} title={`已保存的商业计划书 (${plans.length})`} maxWidth="max-w-2xl">
        {plans.length === 0 ? (
          <p className="text-center text-gray-400 py-8">还没有保存的商业计划书</p>
        ) : (
          <div className="space-y-2">
            {plans.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex-1 cursor-pointer" onClick={() => loadPlan(p)}>
                  <p className="font-medium text-dark-700">{p.projectName}</p>
                  <p className="text-xs text-gray-400">{p.competition} | {p.savedAt?.slice(0, 10)}</p>
                </div>
                <button onClick={() => deletePlan(p)} className="text-red-400 hover:text-red-600 px-2">删除</button>
              </div>
            ))}
          </div>
        )}
      </Modal>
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

function Section({ title, children }) {
  return (
    <div>
      <h4 className="font-medium text-dark-700 mb-1">{title}</h4>
      <p className="text-gray-600 whitespace-pre-wrap">{children}</p>
    </div>
  );
}

function BPScoreChart({ scores, total }) {
  const radarOption = {
    tooltip: { trigger: 'item' },
    radar: {
      indicator: bpRubricDimensions.map((d) => ({ name: d.label, max: 100 })),
      shape: 'polygon',
      splitNumber: 4,
    },
    series: [{
      type: 'radar',
      data: [{
        value: bpRubricDimensions.map((d) => scores[d.key] || 0),
        name: 'BP评分',
        areaStyle: { color: 'rgba(217, 119, 6, 0.2)' },
        lineStyle: { color: '#d97706' },
      }],
    }],
  };

  const level = total >= 80 ? { label: '优秀', color: 'text-green-600' } : total >= 60 ? { label: '良好', color: 'text-amber-600' } : { label: '需改进', color: 'text-red-500' };

  return (
    <div className="space-y-4">
      <div className="text-center">
        <h3 className={`text-3xl font-bold ${level.color}`}>{total}</h3>
        <p className="text-sm text-gray-500">{level.label}</p>
      </div>
      <RadarChart option={radarOption} height={300} />
      <div className="space-y-2">
        {bpRubricDimensions.map((d) => (
          <div key={d.key} className="flex items-center justify-between p-2 bg-gray-50 rounded">
            <div>
              <span className="text-sm font-medium">{d.label}</span>
              <span className="text-xs text-gray-400 ml-2">({d.weight * 100}%) {d.desc}</span>
            </div>
            <span className={`text-sm font-bold ${scores[d.key] >= 70 ? 'text-green-600' : 'text-amber-600'}`}>
              {scores[d.key] || 0}
            </span>
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-400 text-center">评分仅供参考，实际评审以竞赛官方标准为准</p>
    </div>
  );
}