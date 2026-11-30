import { useState, useMemo } from 'react';
import Card from '../components/Card.jsx';
import Modal from '../components/Modal.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import LineChart from '../components/charts/LineChart.jsx';
import BarChart from '../components/charts/BarChart.jsx';
import PieChart from '../components/charts/PieChart.jsx';
import { useUI } from '../context/UIContext.jsx';
import { generateId } from '../utils/text.js';
import { formatDate, getDateRange } from '../utils/date.js';
import { weeklyToMarkdown } from '../utils/exportMarkdown.js';

const EMPTY_REPORT = {
  weekNum: 1,
  dateRange: '',
  progress: [{ desc: '', status: '进行中', percent: 0 }],
  problems: [{ desc: '', severity: '一般', solved: false }],
  plans: [''],
  reflection: '',
};

export default function WeeklyReport({ reports, setReports }) {
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [data, setData] = useState(EMPTY_REPORT);
  const [detailReport, setDetailReport] = useState(null);
  const { confirm } = useUI();
  const [showStats, setShowStats] = useState(false);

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
  const addArrayItem = (key, emptyItem) => setData((prev) => ({ ...prev, [key]: [...prev[key], emptyItem] }));
  const removeArrayItem = (key, idx) => setData((prev) => ({ ...prev, [key]: prev[key].filter((_, i) => i !== idx) }));

  const onWeekNumChange = (weekNum) => {
    const range = getDateRange(weekNum, new Date().getFullYear());
    update('weekNum', weekNum);
    update('dateRange', `${range.start} ~ ${range.end}`);
  };

  const saveReport = () => {
    if (editingId) {
      setReports(reports.map((r) => (r.id === editingId ? { ...data, id: editingId } : r)));
    } else {
      setReports([...reports, { ...data, id: generateId(), createdAt: new Date().toISOString() }]);
    }
    setShowCreate(false);
    setData(EMPTY_REPORT);
    setEditingId(null);
  };

  const editReport = (r) => {
    setData(r);
    setEditingId(r.id);
    setShowCreate(true);
  };

  const deleteReport = async (id) => {
    if (await confirm('确定删除此周报？')) setReports(reports.filter((r) => r.id !== id));
  };

  const sortedReports = useMemo(() => [...reports].sort((a, b) => b.weekNum - a.weekNum), [reports]);

  const stats = useMemo(() => {
    const weeklyCompletion = reports.map((r) => {
      const avg = r.progress.length > 0 ? r.progress.reduce((s, p) => s + (p.percent || 0), 0) / r.progress.length : 0;
      return { week: r.weekNum, completion: Math.round(avg) };
    }).sort((a, b) => a.week - b.week);

    const problemSolveRate = reports.map((r) => {
      if (r.problems.length === 0) return { week: r.weekNum, rate: 100 };
      const solved = r.problems.filter((p) => p.solved).length;
      return { week: r.weekNum, rate: Math.round((solved / r.problems.length) * 100) };
    }).sort((a, b) => a.week - b.week);

    const overallProgress = weeklyCompletion.length > 0
      ? Math.round(weeklyCompletion.reduce((s, w) => s + w.completion, 0) / weeklyCompletion.length)
      : 0;

    return { weeklyCompletion, problemSolveRate, overallProgress };
  }, [reports]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-r from-jutu-50 to-amber-50 rounded-xl p-6 border border-jutu-100">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-xl font-bold text-dark-800 mb-1">📊 周报管理</h2>
            <p className="text-sm text-gray-500">记录每周进展、追踪项目进度、数据可视化统计</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowStats(true)} className="px-3 py-1.5 text-sm bg-white text-gray-600 rounded-lg border border-gray-200 hover:bg-gray-50 transition-all">📈 统计图表</button>
            <button onClick={() => { setData(EMPTY_REPORT); onWeekNumChange(1); setEditingId(null); setShowCreate(true); }} className="px-3 py-1.5 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all">+ 创建周报</button>
          </div>
        </div>
      </div>

      {sortedReports.length === 0 ? (
        <Card hover={false} className="text-center py-12 text-gray-400">
          还没有周报，点击"创建周报"开始记录你的科创旅程吧！
        </Card>
      ) : (
        <div className="space-y-4">
          {sortedReports.map((report) => {
            const avgCompletion = report.progress.length > 0 ? report.progress.reduce((s, p) => s + (p.percent || 0), 0) / report.progress.length : 0;
            const unsolvedProblems = report.problems.filter((p) => !p.solved);
            return (
              <Card key={report.id} hover={false}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-dark-800">第 {report.weekNum} 周周报</h3>
                    <p className="text-xs text-gray-400 mt-1">{report.dateRange}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setDetailReport(report)} className="px-2.5 py-1 text-xs text-jutu-600 bg-jutu-50 rounded border border-jutu-200 hover:bg-jutu-100">详情</button>
                    <button onClick={() => editReport(report)} className="px-2.5 py-1 text-xs text-gray-600 bg-gray-50 rounded border border-gray-200 hover:bg-gray-100">编辑</button>
                    <button onClick={() => deleteReport(report.id)} className="px-2.5 py-1 text-xs text-red-500 bg-red-50 rounded border border-red-200 hover:bg-red-100">删除</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">本周完成度</p>
                    <ProgressBar value={avgCompletion} showLabel />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">进展条目</p>
                    <p className="text-sm font-medium text-dark-700">{report.progress.length} 条 · 已完成 {report.progress.filter(p => p.status === '已完成').length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">待解决问题</p>
                    <p className="text-sm font-medium text-dark-700">{unsolvedProblems.length} 个待解决</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={showCreate} onClose={() => { setShowCreate(false); setEditingId(null); }} title={editingId ? '编辑周报' : '创建周报'} maxWidth="max-w-3xl">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-dark-700 mb-1 block">周次</label>
              <input type="number" min="1" value={data.weekNum} onChange={(e) => onWeekNumChange(parseInt(e.target.value) || 1)} className="input" />
            </div>
            <div>
              <label className="text-sm font-medium text-dark-700 mb-1 block">日期范围</label>
              <input value={data.dateRange} onChange={(e) => update('dateRange', e.target.value)} className="input" placeholder="如：2024-03-04 ~ 2024-03-10" />
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-dark-700 mb-2">本周进展</h4>
            <div className="space-y-2">
              {data.progress.map((p, i) => (
                <div key={i} className="p-3 bg-gray-50 rounded-lg space-y-2">
                  <div className="flex gap-2">
                    <input value={p.desc} onChange={(e) => updateArrayItem('progress', i, 'desc', e.target.value)} className="input flex-1" placeholder="任务描述" />
                    <select value={p.status} onChange={(e) => updateArrayItem('progress', i, 'status', e.target.value)} className="input w-28">
                      <option>进行中</option><option>已完成</option><option>未开始</option>
                    </select>
                    {data.progress.length > 1 && <button onClick={() => removeArrayItem('progress', i)} className="px-2 text-gray-400 hover:text-red-500">✕</button>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">完成度</span>
                    <input type="range" min="0" max="100" value={p.percent} onChange={(e) => updateArrayItem('progress', i, 'percent', parseInt(e.target.value))} className="flex-1 accent-jutu-500" />
                    <span className="text-xs text-jutu-600 w-8">{p.percent}%</span>
                  </div>
                </div>
              ))}
              <button onClick={() => addArrayItem('progress', { desc: '', status: '进行中', percent: 0 })} className="text-sm text-jutu-600 hover:text-jutu-700">+ 添加进展</button>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-dark-700 mb-2">遇到的问题</h4>
            <div className="space-y-2">
              {data.problems.map((p, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input value={p.desc} onChange={(e) => updateArrayItem('problems', i, 'desc', e.target.value)} className="input flex-1" placeholder="问题描述" />
                  <select value={p.severity} onChange={(e) => updateArrayItem('problems', i, 'severity', e.target.value)} className="input w-24">
                    <option>一般</option><option>较严重</option><option>严重</option>
                  </select>
                  <label className="flex items-center gap-1 text-xs text-gray-500">
                    <input type="checkbox" checked={p.solved} onChange={(e) => updateArrayItem('problems', i, 'solved', e.target.checked)} className="accent-jutu-500" />已解决
                  </label>
                  {data.problems.length > 1 && <button onClick={() => removeArrayItem('problems', i)} className="px-2 text-gray-400 hover:text-red-500">✕</button>}
                </div>
              ))}
              <button onClick={() => addArrayItem('problems', { desc: '', severity: '一般', solved: false })} className="text-sm text-jutu-600 hover:text-jutu-700">+ 添加问题</button>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-dark-700 mb-2">下周计划</h4>
            <div className="space-y-2">
              {data.plans.map((p, i) => (
                <div key={i} className="flex gap-2">
                  <input value={p} onChange={(e) => updateArrayItem('plans', i, null, e.target.value)} className="input flex-1" placeholder={`计划任务 ${i + 1}`} />
                  {data.plans.length > 1 && <button onClick={() => removeArrayItem('plans', i)} className="px-2 text-gray-400 hover:text-red-500">✕</button>}
                </div>
              ))}
              <button onClick={() => addArrayItem('plans', '')} className="text-sm text-jutu-600 hover:text-jutu-700">+ 添加计划</button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-dark-700 mb-1 block">学习收获/心得体会</label>
            <textarea value={data.reflection} onChange={(e) => update('reflection', e.target.value)} className="input" rows={3} placeholder="本周学到了什么，有什么感悟..." />
          </div>

          <button onClick={saveReport} className="w-full px-4 py-2 text-white bg-gradient-to-r from-jutu-500 to-jutu-600 rounded-lg hover:shadow-warm transition-all">
            {editingId ? '保存修改' : '保存周报'}
          </button>
        </div>
      </Modal>

      <Modal open={!!detailReport} onClose={() => setDetailReport(null)} title={`第 ${detailReport?.weekNum} 周周报详情`} maxWidth="max-w-2xl">
        {detailReport && <ReportDetail report={detailReport} />}
      </Modal>

      <Modal open={showStats} onClose={() => setShowStats(false)} title="📈 周报数据统计" maxWidth="max-w-3xl">
        {reports.length === 0 ? (
          <p className="text-center text-gray-400 py-8">还没有周报数据</p>
        ) : (
          <div className="space-y-4">
            <LineChart option={{
              title: { text: '各周任务完成率', left: 'center', textStyle: { fontSize: 14 } },
              tooltip: { trigger: 'axis' },
              xAxis: { type: 'category', data: stats.weeklyCompletion.map(w => `第${w.week}周`) },
              yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },
              series: [{ data: stats.weeklyCompletion.map(w => w.completion), type: 'line', smooth: true, areaStyle: { color: 'rgba(249,115,22,0.15)' }, lineStyle: { color: '#F97316', width: 3 }, itemStyle: { color: '#EA580C' } }],
            }} />
            <BarChart option={{
              title: { text: '问题解决率趋势', left: 'center', textStyle: { fontSize: 14 } },
              tooltip: { trigger: 'axis' },
              xAxis: { type: 'category', data: stats.problemSolveRate.map(w => `第${w.week}周`) },
              yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },
              series: [{ data: stats.problemSolveRate.map(w => w.rate), type: 'bar', itemStyle: { color: '#FB923C', borderRadius: [6, 6, 0, 0] } }],
            }} />
            <PieChart option={{
              title: { text: '项目整体进度', left: 'center', textStyle: { fontSize: 14 } },
              series: [{
                type: 'pie', radius: ['50%', '70%'], center: ['50%', '55%'],
                data: [
                  { value: stats.overallProgress, name: '已完成', itemStyle: { color: '#F97316' } },
                  { value: 100 - stats.overallProgress, name: '待完成', itemStyle: { color: '#F3F4F6' } },
                ],
                label: { formatter: '{b}\n{d}%', fontSize: 13 },
              }],
            }} />
          </div>
        )}
      </Modal>

    </div>
  );
}

function ReportDetail({ report }) {
  const sortedProblems = [...report.problems].sort((a, b) => {
    const order = { '严重': 0, '较严重': 1, '一般': 2 };
    return order[a.severity] - order[b.severity];
  });

  return (
    <div className="space-y-4 text-sm">
      <div className="text-center pb-3 border-b border-jutu-200">
        <h2 className="text-xl font-bold text-dark-800">第 {report.weekNum} 周周报</h2>
        <p className="text-gray-500 mt-1">{report.dateRange}</p>
      </div>
      <div>
        <h4 className="font-semibold text-dark-700 mb-2">本周进展</h4>
        <div className="space-y-2">
          {report.progress.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${p.status === '已完成' ? 'bg-green-100 text-green-600' : 'bg-jutu-100 text-jutu-600'}`}>
                {p.status === '已完成' ? '✓' : '○'}
              </span>
              <span className="flex-1">{p.desc}</span>
              <span className="text-xs text-gray-400">{p.percent}%</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h4 className="font-semibold text-dark-700 mb-2">问题清单（按严重程度排序）</h4>
        {sortedProblems.length === 0 ? <p className="text-gray-400">无</p> : (
          <div className="space-y-1">
            {sortedProblems.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className={`px-1.5 py-0.5 text-xs rounded ${p.severity === '严重' ? 'bg-red-100 text-red-600' : p.severity === '较严重' ? 'bg-amber-100 text-amber-600' : 'bg-gray-100 text-gray-500'}`}>{p.severity}</span>
                <span className="flex-1">{p.desc}</span>
                <span className={p.solved ? 'text-green-500' : 'text-gray-400'}>{p.solved ? '已解决' : '待解决'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div>
        <h4 className="font-semibold text-dark-700 mb-2">下周计划</h4>
        <ul className="list-disc ml-5 space-y-1">{report.plans.filter(p => p).map((p, i) => <li key={i}>{p}</li>)}</ul>
      </div>
      {report.reflection && (
        <div>
          <h4 className="font-semibold text-dark-700 mb-2">心得体会</h4>
          <p className="text-gray-600 leading-relaxed">{report.reflection}</p>
        </div>
      )}
      <div className="text-center pt-3 space-x-3">
        <button onClick={() => window.print()} className="px-6 py-2 text-white bg-jutu-500 rounded-lg hover:bg-jutu-600">🖨 打印导出</button>
        <button onClick={() => weeklyToMarkdown(report)} className="px-6 py-2 text-white bg-green-600 rounded-lg hover:bg-green-700">📝 导出 Markdown</button>
      </div>
    </div>
  );
}
