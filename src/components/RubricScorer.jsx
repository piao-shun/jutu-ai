import { useState, useMemo, useEffect } from 'react';
import RadarChart from './charts/RadarChart.jsx';
import { rubricDimensions, calculateTotalScore, getScoreLevel, getImprovementSuggestions } from '../data/rubrics.js';

export default function RubricScorer({ data, onClose }) {
  const [scores, setScores] = useState(() => autoScore(data));
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    setScores(autoScore(data));
  }, [data]);

  function autoScore(d) {
    const s = {};
    s.functionality = calcCompleteness(d);
    s.codearts_usage = calcCodeArtsUsage(d);
    s.innovation = d.innovations?.filter(i => i.point).length >= 2 ? 75 : 50;
    s.tech_quality = d.techRoute && d.researchMethod ? 70 : 40;
    s.delivery = d.projectName && d.background ? 70 : 40;
    return s;
  }

  function calcCodeArtsUsage(d) {
    let score = 40;
    const techRoute = (d.techRoute || '').toLowerCase();
    const background = (d.background || '').toLowerCase();
    const innovations = (d.innovations || []).map(i => (i.point || '').toLowerCase()).join(' ');
    const allText = techRoute + ' ' + background + ' ' + innovations;

    if (/码道|codearts|codeart|ai辅助|ai工具|智能体|agent|大模型|llm|deepseek/.test(allText)) score += 25;
    if (/代码生成|自动生成|脚手架|scaffold|模板/.test(allText)) score += 10;
    if (/调试|排错|测试|单元测试|coverage/.test(allText)) score += 10;
    if (d.members?.filter(m => m.name).length >= 2) score += 5;
    if (d.schedule?.filter(s => s.time).length >= 3) score += 10;
    return Math.min(100, score);
  }

  function calcCompleteness(d) {
    let filled = 0;
    let total = 10;
    if (d.projectName) filled++;
    if (d.competition) filled++;
    if (d.background) filled++;
    if (d.problem) filled++;
    if (d.significance) filled++;
    if (d.overallGoal) filled++;
    if (d.techRoute) filled++;
    if (d.outcomeForm) filled++;
    if (d.members?.filter(m => m.name).length > 0) filled++;
    if (d.schedule?.filter(s => s.time).length > 0) filled++;
    return Math.round((filled / total) * 100);
  }

  const totalScore = useMemo(() => calculateTotalScore(scores), [scores]);
  const level = useMemo(() => getScoreLevel(totalScore), [totalScore]);
  const suggestions = useMemo(() => getImprovementSuggestions(scores), [scores]);

  const radarOption = useMemo(() => ({
    tooltip: { trigger: 'item' },
    radar: {
      indicator: rubricDimensions.map(d => ({ name: d.label, max: 100 })),
      shape: 'polygon',
      splitNumber: 5,
      axisName: { color: '#374151', fontSize: 12 },
      splitLine: { lineStyle: { color: '#E5E7EB' } },
      splitArea: { areaStyle: { color: ['#F9FAFB', '#FFFFFF'] } },
      axisLine: { lineStyle: { color: '#E5E7EB' } },
    },
    series: [{
      type: 'radar',
      data: [{
        value: rubricDimensions.map(d => scores[d.key] || 0),
        name: '评分',
        areaStyle: { color: 'rgba(249, 115, 22, 0.2)' },
        lineStyle: { color: '#F97316', width: 2 },
        itemStyle: { color: '#F97316' },
      }],
    }],
  }), [scores]);

  const updateScore = (key, value) => setScores(prev => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-dark-800">📊 初赛评分标准（总分100分）</h3>
        {onClose && (
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <RadarChart option={radarOption} style={{ height: '280px' }} />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col justify-center items-center">
          <div className="text-5xl font-bold" style={{ color: level.color }}>{totalScore}</div>
          <div className="text-lg font-medium mt-1" style={{ color: level.color }}>{level.level}</div>
          <p className="text-sm text-gray-500 mt-2 text-center">{level.desc}</p>
          <div className="w-full mt-4 space-y-1">
            {rubricDimensions.map(dim => (
              <div key={dim.key} className="flex items-center justify-between text-xs">
                <span className="text-gray-600">{dim.label}（{dim.weight}%）</span>
                <span className="font-medium" style={{ color: (scores[dim.key] || 0) >= 75 ? '#10B981' : (scores[dim.key] || 0) >= 60 ? '#F59E0B' : '#EF4444' }}>
                  {scores[dim.key] || 0}分
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-semibold text-dark-700">评分细则（可调整）</h4>
          <button onClick={() => setShowDetails(!showDetails)} className="text-xs text-jutu-600 hover:text-jutu-700">
            {showDetails ? '收起说明' : '展开说明'}
          </button>
        </div>
        <div className="space-y-3">
          {rubricDimensions.map(dim => (
            <div key={dim.key}>
              <div className="flex items-center justify-between mb-1">
                <div>
                  <span className="text-sm font-medium text-dark-700">{dim.label}</span>
                  <span className="text-xs text-gray-400 ml-2">权重 {dim.weight}%</span>
                </div>
                <span className="text-sm font-bold" style={{ color: (scores[dim.key] || 0) >= 75 ? '#10B981' : (scores[dim.key] || 0) >= 60 ? '#F59E0B' : '#EF4444' }}>
                  {scores[dim.key] || 0}
                </span>
              </div>
              {showDetails && (
                <p className="text-xs text-gray-400 mb-1">{dim.description}</p>
              )}
              <input
                type="range"
                min="0"
                max="100"
                value={scores[dim.key] || 0}
                onChange={(e) => updateScore(dim.key, parseInt(e.target.value))}
                className="w-full accent-jutu-500"
              />
              {showDetails && (
                <div className="text-xs text-gray-500 mt-1">
                  {dim.criteria.find(c => Math.abs(c.score - (scores[dim.key] || 0)) <= 12)?.desc || ''}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
          <h4 className="font-semibold text-amber-800 mb-2">💡 改进建议</h4>
          <div className="space-y-2">
            {suggestions.map((s, i) => (
              <div key={i} className="text-sm">
                <span className={`inline-block px-2 py-0.5 text-xs rounded mr-2 ${s.priority === '高' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                  {s.priority}优先
                </span>
                {s.suggestion}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}