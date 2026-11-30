import { useState, useEffect, useRef } from 'react';
import Card from '../components/Card.jsx';
import { searchAcademic } from '../services/academicApi.js';
import { useUI } from '../context/UIContext.jsx';

// P1-2：文献页改为在线检索（OpenAlex/Crossref），内置 335 条文献库已删除。
// 两种空态严格区分：搜到 0 条 vs 网络失败，不能都显示"暂无数据"。
export default function LiteratureSearch() {
  const [kw, setKw] = useState('');
  const [results, setResults] = useState(null); // null = 还没搜索过
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { showToast } = useUI();
  const reqIdRef = useRef(0);

  useEffect(() => () => { reqIdRef.current += 1; }, []);

  const runSearch = async () => {
    if (!kw.trim()) {
      showToast('请输入检索关键词', 'error');
      return;
    }
    const myId = ++reqIdRef.current;
    setLoading(true);
    setErrorMsg('');
    setResults(null);
    const res = await searchAcademic(kw.trim());
    if (myId !== reqIdRef.current) return;
    setLoading(false);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    setResults(res);
    if (res.length === 0) showToast('没有匹配的文献，换个关键词试试', 'info');
  };

  return (
    <div className="space-y-4">
      <Card>
        <h1 className="text-xl font-bold text-dark-800 mb-1">📚 文献在线检索</h1>
        <p className="text-sm text-gray-500">
          数据来源：OpenAlex（2.4 亿+ 作品）与 Crossref，实时在线检索。引用时请核对原文。
        </p>
        <div className="flex gap-2 mt-3">
          <input
            value={kw}
            onChange={(e) => setKw(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && runSearch()}
            className="input flex-1"
            placeholder="输入关键词，如：深度学习、图像分类、创新创业"
          />
          <button
            onClick={runSearch}
            disabled={loading}
            className="px-4 py-2 text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all disabled:opacity-50"
          >
            {loading ? '检索中...' : '🔍 检索'}
          </button>
        </div>
      </Card>

      {loading && (
        <Card>
          <p className="text-center text-gray-400 py-8 animate-pulse">
            检索中…（OpenAlex → Crossref 自动降级，8 秒超时）
          </p>
        </Card>
      )}

      {errorMsg && (
        <Card>
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-700">
            ⚠ {errorMsg}
          </div>
        </Card>
      )}

      {results && results.length === 0 && !errorMsg && (
        <Card>
          <p className="text-center text-gray-400 py-8">没有匹配的文献，换个关键词试试</p>
        </Card>
      )}

      {results && results.length > 0 && (
        <Card>
          <p className="text-xs text-gray-400 mb-2">共 {results.length} 条结果</p>
          <div className="space-y-3">
            {results.map((r, i) => (
              <div key={i} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <h3 className="font-medium text-dark-800">
                  {r.url ? (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-jutu-600 transition-colors"
                    >
                      {r.title}
                    </a>
                  ) : (
                    r.title
                  )}
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  {r.authors.join(', ') || '佚名'} · {r.year || '年份不详'} · {r.source || '来源不详'} · 被引{' '}
                  {r.cited_by_count}
                </p>
                {r.doi && (
                  <a
                    href={`https://doi.org/${r.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:underline"
                  >
                    DOI: {r.doi}
                  </a>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
