import { useState, useMemo } from 'react';
import Card from '../components/Card.jsx';
import Modal from '../components/Modal.jsx';
import { literatures } from '../data/literatures.js';
import { fields, majors } from '../data/majors.js';
import { getFieldsForMajor } from '../data/vocab.js';
import { useUI } from '../context/UIContext.jsx';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { calculateTopicSimilarity } from '../utils/similarity.js';
import { generateId } from '../utils/text.js';
import { searchAcademic } from '../services/academicApi.js';
import { parsePastedLiterature, parseBatchPasted } from '../utils/parseLiterature.js';


export default function LiteratureSearch({ favorites, onToggleFavorite }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedField, setSelectedField] = useState('');
  const [selectedMajor, setSelectedMajor] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [sortBy, setSortBy] = useState('relevance');
  const [detailLit, setDetailLit] = useState(null);
  const [showCheck, setShowCheck] = useState(false);
  const [checkTitle, setCheckTitle] = useState('');
  const [checkKeywords, setCheckKeywords] = useState('');
  const [checkResult, setCheckResult] = useState(null);
  const [selectedLits, setSelectedLits] = useState([]);
  const [showSummary, setShowSummary] = useState(false);
  const [customLits, setCustomLits] = useLocalStorage('jutu_custom_literatures', []);
  const [showOnline, setShowOnline] = useState(false);
  const [onlineQuery, setOnlineQuery] = useState('');
  const [onlineSource, setOnlineSource] = useState('auto');
  const [onlineResults, setOnlineResults] = useState([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pastePreview, setPastePreview] = useState([]);
  const [showUnverified, setShowUnverified] = useState(false);
  const { showToast } = useUI();

  const allLits = useMemo(() => [...customLits, ...literatures], [customLits]);

  const years = useMemo(() => [...new Set(allLits.map((l) => l.year))].sort((a, b) => b - a), [allLits]);

  const filteredLits = useMemo(() => {
    let result = allLits;
    if (!showUnverified) result = result.filter((l) => l.verified);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.abstract.toLowerCase().includes(q) ||
          l.keywords.some((k) => k.toLowerCase().includes(q)) ||
          l.authors.toLowerCase().includes(q)
      );
    }
    if (selectedMajor) {
      const majorFields = getFieldsForMajor(selectedMajor);
      result = result.filter((l) => majorFields.includes(l.field));
    }
    if (selectedField) result = result.filter((l) => l.field === selectedField);
    if (selectedYear) result = result.filter((l) => l.year === parseInt(selectedYear));

    if (sortBy === 'year') result = [...result].sort((a, b) => b.year - a.year);
    else if (sortBy === 'citations') result = [...result].sort((a, b) => b.citations - a.citations);
    return result;
  }, [allLits, searchQuery, selectedMajor, selectedField, selectedYear, sortBy, showUnverified]);

  const runCheck = () => {
    if (!checkTitle) {
      showToast('请输入选题标题', 'error');
      return;
    }
    const keywords = checkKeywords.split(/[,，\s]+/).filter(Boolean);
    let verifiedLits = allLits.filter((l) => l.verified);
    let dataWarning = '';
    if (verifiedLits.length === 0) {
      verifiedLits = allLits;
      dataWarning = '当前无已核实文献，查重结果基于未核实数据，仅供参考';
    }
    const results = calculateTopicSimilarity(checkTitle, keywords, verifiedLits);
    const topSimilar = results.filter((r) => r.similarity > 5).slice(0, 10);
    const fieldsCount = {};
    topSimilar.forEach((r) => { fieldsCount[r.field] = (fieldsCount[r.field] || 0) + 1; });
    const crowdedFields = Object.entries(fieldsCount).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const allFields = fields.filter((f) => !crowdedFields.find((cf) => cf[0] === f));

    setCheckResult({
      topSimilar,
      avgSimilarity: Math.round(topSimilar.reduce((s, r) => s + r.similarity, 0) / Math.max(topSimilar.length, 1)),
      crowdedFields: crowdedFields.map((cf) => cf[0]),
      suggestions: allFields.slice(0, 4),
      dataWarning,
    });
  };

  const toggleSelect = (id) => {
    setSelectedLits((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectedDetails = allLits.filter((l) => selectedLits.includes(l.id));

  const runOnlineSearch = async () => {
    if (!onlineQuery.trim()) {
      showToast('请输入检索关键词', 'error');
      return;
    }
    setOnlineLoading(true);
    setOnlineResults([]);
    try {
      const results = await searchAcademic(onlineQuery, onlineSource, 10);
      setOnlineResults(results);
      if (results.length === 0) showToast('未找到相关文献', 'info');
    } catch (err) {
      showToast(`在线检索失败：${err.message}`, 'error');
    } finally {
      setOnlineLoading(false);
    }
  };

  const importOnlineResult = (item) => {
    const exists = customLits.some((l) => l.title === item.title && l.year === item.year);
    if (exists) {
      showToast('该文献已导入', 'info');
      return;
    }
    const newLit = { ...item, id: generateId(), source: item.source || '在线检索' };
    setCustomLits([newLit, ...customLits]);
    showToast(`已导入：${item.title.slice(0, 20)}...`, 'success');
  };

  const parsePaste = () => {
    const parsed = parseBatchPasted(pasteText);
    setPastePreview(parsed);
    if (parsed.length === 0) showToast('未能解析出有效文献，请检查格式', 'error');
    else showToast(`解析出 ${parsed.length} 篇文献`, 'success');
  };

  const confirmPasteImport = () => {
    const newLits = pastePreview.map((p) => ({ ...p, id: generateId() }));
    setCustomLits([...newLits, ...customLits]);
    showToast(`已导入 ${newLits.length} 篇文献`, 'success');
    setShowPaste(false);
    setPasteText('');
    setPastePreview([]);
  };

  const deleteCustomLit = (id) => {
    setCustomLits(customLits.filter((l) => l.id !== id));
    showToast('已删除', 'info');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-r from-jutu-50 to-amber-50 rounded-xl p-6 border border-jutu-100">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-xl font-bold text-dark-800 mb-1">📚 文献检索</h2>
            <p className="text-sm text-gray-500">搜索文献、选题查重、研究思路提炼</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setShowOnline(true)} className="px-3 py-1.5 text-sm bg-white text-blue-600 rounded-lg border border-blue-200 hover:bg-blue-50 transition-all">🌐 在线检索</button>
            <button onClick={() => setShowPaste(true)} className="px-3 py-1.5 text-sm bg-white text-green-600 rounded-lg border border-green-200 hover:bg-green-50 transition-all">📋 粘贴导入</button>
            <button onClick={() => setShowCheck(true)} className="px-3 py-1.5 text-sm bg-white text-jutu-600 rounded-lg border border-jutu-200 hover:bg-jutu-50 transition-all">🔍 选题查重</button>
            <button onClick={() => selectedLits.length >= 2 ? setShowSummary(true) : showToast('请至少选择2篇文献', 'error')} className="px-3 py-1.5 text-sm bg-white text-gray-600 rounded-lg border border-gray-200 hover:bg-gray-50 transition-all">📝 思路提炼 ({selectedLits.length})</button>
          </div>
        </div>
      </div>

      <Card hover={false}>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="input md:col-span-2" placeholder="搜索标题、摘要、关键词、作者..." />
          <select value={selectedMajor} onChange={(e) => setSelectedMajor(e.target.value)} className="input" title="按我的专业推荐对应领域文献">
            <option value="">我的专业（推荐）</option>
            {majors.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={selectedField} onChange={(e) => setSelectedField(e.target.value)} className="input">
            <option value="">所有领域</option>
            {fields.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className="input">
            <option value="">所有年份</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex items-center justify-between mt-3">
          <div className="flex gap-2">
            {['relevance', 'year', 'citations'].map((s) => (
              <button key={s} onClick={() => setSortBy(s)} className={`px-3 py-1 text-xs rounded-lg border transition-all ${sortBy === s ? 'bg-jutu-50 text-jutu-700 border-jutu-300' : 'bg-white text-gray-500 border-gray-200'}`}>
                {s === 'relevance' ? '相关度' : s === 'year' ? '年份' : '引用数'}
              </button>
            ))}
            <button onClick={() => setShowUnverified(!showUnverified)} className={`px-3 py-1 text-xs rounded-lg border transition-all ${showUnverified ? 'bg-amber-50 text-amber-700 border-amber-300' : 'bg-white text-gray-500 border-gray-200'}`}>
              {showUnverified ? '✓ 显示待核实' : '仅已核实'}
            </button>
          </div>
          <span className="text-sm text-gray-500">共 <b className="text-jutu-600">{filteredLits.length}</b> 篇</span>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredLits.map((lit) => (
          <Card key={lit.id} className="group">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-bold text-dark-800 group-hover:text-jutu-600 transition-colors cursor-pointer flex-1" onClick={() => setDetailLit(lit)}>
                {lit.title}
              </h3>
              <div className="flex gap-1 ml-2">
                <button onClick={() => toggleSelect(lit.id)} className={`w-6 h-6 rounded border flex items-center justify-center text-xs transition-all ${selectedLits.includes(lit.id) ? 'bg-jutu-500 text-white border-jutu-500' : 'bg-white text-gray-300 border-gray-300'}`}>✓</button>
                <button onClick={() => onToggleFavorite(lit.id)} className={`text-lg transition-all ${favorites.includes(lit.id) ? 'text-amber-500' : 'text-gray-300 hover:text-amber-400'}`}>{favorites.includes(lit.id) ? '★' : '☆'}</button>
              </div>
            </div>
            <p className="text-xs text-gray-400 mb-2">{lit.authors} · {lit.venue} · {lit.year}</p>
            <p className="text-sm text-gray-500 line-clamp-2 mb-3">{lit.abstract}</p>
            <div className="flex flex-wrap gap-1.5">
              {lit.keywords.slice(0, 4).map((k) => (
                <span key={k} className="px-2 py-0.5 text-xs bg-gray-50 text-gray-600 rounded border border-gray-200">{k}</span>
              ))}
            </div>
            <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-50">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">领域：{lit.field}</span>
                {lit.source && <span className="px-1.5 py-0.5 text-xs bg-blue-50 text-blue-600 rounded">{lit.source}</span>}
                {lit.verified === false && <span className="px-1.5 py-0.5 text-xs bg-amber-50 text-amber-600 rounded border border-amber-200" title="该文献尚未人工核实，不参与查重">待核实</span>}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-jutu-500">引用 {lit.citations}</span>
                {lit.source && lit.source !== '内置' && (
                  <button onClick={() => deleteCustomLit(lit.id)} className="text-xs text-red-400 hover:text-red-600 transition-all" aria-label="删除导入文献">✕</button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={!!detailLit} onClose={() => setDetailLit(null)} title="文献详情">
        {detailLit && (
          <div className="space-y-3">
            <h3 className="text-lg font-bold text-dark-800">{detailLit.title}</h3>
            <p className="text-sm text-gray-500">{detailLit.authors}</p>
            <p className="text-sm text-gray-500">{detailLit.venue} · {detailLit.year} · 引用{detailLit.citations}次</p>
            <div className="flex flex-wrap gap-2">
              {detailLit.keywords.map((k) => <span key={k} className="px-2.5 py-1 text-sm bg-jutu-50 text-jutu-700 rounded border border-jutu-100">{k}</span>)}
            </div>
            <div>
              <h4 className="font-semibold text-dark-700 mb-1">摘要</h4>
              <p className="text-sm text-gray-600 leading-relaxed">{detailLit.abstract}</p>
            </div>
            <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
              <span className="text-sm text-gray-500">研究领域：{detailLit.field}</span>
              <button onClick={() => onToggleFavorite(detailLit.id)} className={`ml-auto px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${favorites.includes(detailLit.id) ? 'bg-amber-100 text-amber-700' : 'bg-amber-50 text-amber-600 border border-amber-200 hover:bg-amber-100'}`}>
                {favorites.includes(detailLit.id) ? '★ 已收藏' : '☆ 收藏'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={showCheck} onClose={() => { setShowCheck(false); setCheckResult(null); }} title="🔍 选题查重" maxWidth="max-w-3xl">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-dark-700 mb-1 block">选题标题</label>
            <input value={checkTitle} onChange={(e) => setCheckTitle(e.target.value)} className="input" placeholder="输入你的选题标题" />
          </div>
          <div>
            <label className="text-sm font-medium text-dark-700 mb-1 block">关键词（逗号分隔）</label>
            <input value={checkKeywords} onChange={(e) => setCheckKeywords(e.target.value)} className="input" placeholder="如：深度学习,图像分类,轻量化" />
          </div>
          <button onClick={runCheck} className="w-full px-4 py-2 text-white bg-gradient-to-r from-jutu-500 to-jutu-600 rounded-lg hover:shadow-warm transition-all">开始查重分析</button>

          {checkResult && (
            <div className="space-y-4 pt-4 border-t border-gray-100">
              {checkResult.dataWarning && (
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-sm text-amber-700">
                  ⚠ {checkResult.dataWarning}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-jutu-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-jutu-600">{checkResult.avgSimilarity}%</div>
                  <div className="text-xs text-gray-500">平均相似度</div>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-dark-700">{checkResult.topSimilar.length}</div>
                  <div className="text-xs text-gray-500">高度相关文献数</div>
                </div>
              </div>

              {checkResult.crowdedFields.length > 0 && (
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <h4 className="font-semibold text-amber-800 mb-1">⚠ 研究密集方向</h4>
                  <p className="text-sm text-amber-700">以下方向已有大量研究，需注意差异化：{checkResult.crowdedFields.join('、')}</p>
                </div>
              )}

              <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-semibold text-green-800 mb-1">💡 创新空间建议</h4>
                <p className="text-sm text-green-700">以下方向研究较少，仍有创新空间：{checkResult.suggestions.join('、')}</p>
                <p className="text-sm text-green-700 mt-1">差异化策略：可尝试跨领域融合、新场景应用、方法改进等角度切入。</p>
              </div>

              {checkResult.topSimilar.length > 0 && (
                <div>
                  <h4 className="font-semibold text-dark-700 mb-2">最相似的文献</h4>
                  <div className="space-y-2">
                    {checkResult.topSimilar.slice(0, 5).map((lit) => (
                      <div key={lit.id} className="p-3 bg-gray-50 rounded-lg flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-dark-700">{lit.title}</p>
                          <p className="text-xs text-gray-400">{lit.authors} · {lit.year}</p>
                        </div>
                        <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-jutu-100 text-jutu-700">相似度 {lit.similarity}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <Modal open={showSummary} onClose={() => setShowSummary(false)} title="📝 研究思路提炼" maxWidth="max-w-2xl">
        <ResearchSummary lits={selectedDetails} />
      </Modal>

      <Modal open={showOnline} onClose={() => { setShowOnline(false); setOnlineResults([]); setOnlineQuery(''); }} title="🌐 在线学术检索" maxWidth="max-w-3xl">
        <div className="space-y-4">
          <div className="flex gap-2">
            <input value={onlineQuery} onChange={(e) => setOnlineQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && runOnlineSearch()} className="input flex-1" placeholder="输入关键词检索 Semantic Scholar / OpenAlex..." />
            <select value={onlineSource} onChange={(e) => setOnlineSource(e.target.value)} className="input w-32">
              <option value="auto">自动</option>
              <option value="semantic">Semantic Scholar</option>
              <option value="openalex">OpenAlex</option>
            </select>
            <button onClick={runOnlineSearch} disabled={onlineLoading} className="px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-all disabled:opacity-50">{onlineLoading ? '检索中...' : '检索'}</button>
          </div>
          <p className="text-xs text-gray-400">数据来源：Semantic Scholar（2亿+论文）和 OpenAlex（2.4亿+作品），支持 CORS 浏览器直连。</p>
          {onlineResults.length > 0 && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {onlineResults.map((item, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="font-medium text-dark-800 flex-1">{item.title}</h4>
                    <button onClick={() => importOnlineResult(item)} className="px-2 py-1 text-xs text-green-600 bg-green-50 border border-green-200 rounded hover:bg-green-100 transition-all whitespace-nowrap">+ 导入</button>
                  </div>
                  <p className="text-xs text-gray-400 mb-1">{item.authors} · {item.venue} · {item.year} · 引用 {item.citations}</p>
                  <p className="text-sm text-gray-500 line-clamp-2">{item.abstract}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    <span className="px-1.5 py-0.5 text-xs bg-blue-50 text-blue-600 rounded">{item.source}</span>
                    {item.keywords.slice(0, 3).map((k) => <span key={k} className="px-1.5 py-0.5 text-xs bg-gray-100 text-gray-500 rounded">{k}</span>)}
                  </div>
                </div>
              ))}
            </div>
          )}
          {!onlineLoading && onlineResults.length === 0 && onlineQuery && (
            <p className="text-sm text-gray-400 text-center py-4">输入关键词后点击检索</p>
          )}
        </div>
      </Modal>

      <Modal open={showPaste} onClose={() => { setShowPaste(false); setPasteText(''); setPastePreview([]); }} title="📋 粘贴导入文献" maxWidth="max-w-3xl">
        <div className="space-y-4">
          <p className="text-sm text-gray-500">从知网、万方、Google Scholar 等复制文献信息，粘贴到下方文本框。支持标签格式（题名：/作者：/摘要：）、引文格式（作者. 题名[J]. 期刊, 年份）和自由文本，多篇文献用空行分隔。</p>
          <textarea value={pasteText} onChange={(e) => setPasteText(e.target.value)} className="input min-h-[160px] font-mono text-sm" placeholder={`题名：基于深度学习的图像分类研究\n作者：张伟, 李明\n摘要：本文提出...\n关键词：深度学习, 图像分类\n来源：计算机学报\n年份：2023\n\n（多篇文献用空行分隔）`} />
          <div className="flex gap-2">
            <button onClick={parsePaste} className="px-4 py-2 text-white bg-green-600 rounded-lg hover:bg-green-700 transition-all">解析预览</button>
            {pastePreview.length > 0 && (
              <button onClick={confirmPasteImport} className="px-4 py-2 text-white bg-jutu-600 rounded-lg hover:bg-jutu-700 transition-all">确认导入 {pastePreview.length} 篇</button>
            )}
          </div>
          {pastePreview.length > 0 && (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {pastePreview.map((p, idx) => (
                <div key={idx} className="p-3 bg-green-50 rounded-lg border border-green-100">
                  <h4 className="font-medium text-dark-800 text-sm">{p.title}</h4>
                  <p className="text-xs text-gray-400 mt-0.5">{p.authors} · {p.venue} · {p.year} · {p.field}</p>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{p.abstract}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

    </div>
  );
}

function ResearchSummary({ lits }) {
  const allKeywords = {};
  lits.forEach((l) => l.keywords.forEach((k) => { allKeywords[k] = (allKeywords[k] || 0) + 1; }));
  const topKeywords = Object.entries(allKeywords).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const fields = [...new Set(lits.map((l) => l.field))];
  const years = lits.map((l) => l.year).sort();

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">已分析 {lits.length} 篇文献</p>
      <div>
        <h4 className="font-semibold text-dark-700 mb-2">共同研究趋势</h4>
        <div className="flex flex-wrap gap-2">
          {topKeywords.map(([k, count]) => (
            <span key={k} className="px-2.5 py-1 text-sm bg-jutu-50 text-jutu-700 rounded border border-jutu-100">
              {k} <span className="text-xs text-jutu-400">({count})</span>
            </span>
          ))}
        </div>
      </div>
      <div>
        <h4 className="font-semibold text-dark-700 mb-2">涉及研究领域</h4>
        <div className="flex flex-wrap gap-2">
          {fields.map((f) => <span key={f} className="px-3 py-1 text-sm bg-gray-50 text-gray-600 rounded border border-gray-200">{f}</span>)}
        </div>
      </div>
      <div>
        <h4 className="font-semibold text-dark-700 mb-2">潜在研究方向建议</h4>
        <ul className="space-y-1.5 text-sm text-gray-600">
          <li>▸ 结合 {topKeywords.slice(0, 2).map(([k]) => k).join('与')} 的交叉应用</li>
          <li>▸ 将 {fields[0] || '该领域'} 方法迁移到新场景</li>
          <li>▸ 针对 {topKeywords[0]?.[0] || '核心问题'} 的效率/精度优化</li>
          <li>▸ 时间跨度 {years[0]}-{years[years.length - 1]}，趋势向 {topKeywords.slice(0, 3).map(([k]) => k).join('、')} 集中</li>
        </ul>
      </div>
    </div>
  );
}
