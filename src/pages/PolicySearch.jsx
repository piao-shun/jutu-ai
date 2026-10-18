import { useState, useMemo } from 'react';
import Card from '../components/Card.jsx';
import Modal from '../components/Modal.jsx';
import { policies, policyCategories, policyLevels } from '../data/policies.js';
import { useUI } from '../context/UIContext.jsx';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { getPolicyFreshness } from '../services/rag.js';

const FRESHNESS_LABEL = { fresh: '时效良好', aging: '更新较久', stale: '需核实最新', unknown: '' };
const FRESHNESS_STYLE = {
  fresh: 'bg-green-50 text-green-600 border-green-200',
  aging: 'bg-amber-50 text-amber-600 border-amber-200',
  stale: 'bg-red-50 text-red-500 border-red-200',
  unknown: 'hidden',
};

export default function PolicySearch() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [detailPolicy, setDetailPolicy] = useState(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useLocalStorage('jutu_favorite_policies', []);
  const { showToast } = useUI();

  const filteredPolicies = useMemo(() => {
    let result = policies;
    if (favoritesOnly) result = result.filter((p) => favorites.includes(p.id));
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          p.issuer.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (selectedCategory) result = result.filter((p) => p.category === selectedCategory);
    if (selectedLevel) result = result.filter((p) => p.level === selectedLevel);
    return result;
  }, [favoritesOnly, favorites, searchQuery, selectedCategory, selectedLevel]);

  const toggleFavorite = (id) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const stats = useMemo(() => {
    const byCategory = {};
    policyCategories.forEach((c) => { byCategory[c] = policies.filter((p) => p.category === c).length; });
    return byCategory;
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-r from-jutu-50 to-teal-50 rounded-xl p-6 border border-jutu-100">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-xl font-bold text-dark-800 mb-1">📜 政策检索</h2>
            <p className="text-sm text-gray-500">按类别/级别/关键词筛选科创政策，时效标记辅助判断</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {policyCategories.map((c) => (
              <span key={c} className="px-2 py-1 text-xs bg-white text-gray-500 rounded-lg border border-gray-200">
                {c} {stats[c]}
              </span>
            ))}
          </div>
        </div>
      </div>

      <Card hover={false}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="input md:col-span-2" placeholder="搜索标题、内容、发布部门、标签..." />
          <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="input">
            <option value="">所有类别</option>
            {policyCategories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={selectedLevel} onChange={(e) => setSelectedLevel(e.target.value)} className="input">
            <option value="">所有级别</option>
            {policyLevels.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        <div className="flex items-center justify-between mt-3">
          <div className="flex gap-2 flex-wrap">
            {favorites.length > 0 && (
              <button onClick={() => setFavoritesOnly((v) => !v)} className={`px-3 py-1 text-xs rounded-lg border ${favoritesOnly ? 'bg-amber-500 text-white border-amber-500' : 'bg-amber-50 text-amber-600 border-amber-200'}`}>
                ⭐ 只看收藏 ({favorites.length})
              </button>
            )}
            {(searchQuery || selectedCategory || selectedLevel || favoritesOnly) && (
              <button onClick={() => { setSearchQuery(''); setSelectedCategory(''); setSelectedLevel(''); setFavoritesOnly(false); }} className="px-3 py-1 text-xs text-gray-500 rounded-lg border border-gray-200">清空筛选</button>
            )}
          </div>
          <span className="text-sm text-gray-500">共 <b className="text-jutu-600">{filteredPolicies.length}</b> 条</span>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredPolicies.map((p) => {
          const freshness = getPolicyFreshness(p.updatedAt);
          return (
            <Card key={p.id} className="group">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-bold text-dark-800 group-hover:text-jutu-600 transition-colors cursor-pointer flex-1" onClick={() => setDetailPolicy(p)}>
                  {p.title}
                </h3>
                <button onClick={() => toggleFavorite(p.id)} className={`text-lg transition-all ${favorites.includes(p.id) ? 'text-amber-500' : 'text-gray-300 hover:text-amber-400'}`} aria-label="收藏政策">
                  {favorites.includes(p.id) ? '★' : '☆'}
                </button>
              </div>
              <p className="text-xs text-gray-400 mb-2">{p.level} · {p.issuer} · {p.year}</p>
              <p className="text-sm text-gray-500 line-clamp-2 mb-3">{p.summary}</p>
              <div className="flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 text-xs bg-jutu-50 text-jutu-600 rounded border border-jutu-200">{p.category}</span>
                <span className={`px-2 py-0.5 text-xs rounded border ${FRESHNESS_STYLE[freshness.status]}`}>{FRESHNESS_LABEL[freshness.status]}</span>
                {p.tags.slice(0, 3).map((t) => (
                  <span key={t} className="px-2 py-0.5 text-xs bg-gray-50 text-gray-600 rounded border border-gray-200">{t}</span>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      {filteredPolicies.length === 0 && (
        <Card hover={false}>
          <p className="text-center text-gray-400 py-8">没有符合条件的政策，试试清空筛选</p>
        </Card>
      )}

      <Modal open={!!detailPolicy} onClose={() => setDetailPolicy(null)} title="政策详情" maxWidth="max-w-2xl">
        {detailPolicy && (
          <div className="space-y-4 text-sm">
            <h3 className="text-lg font-bold text-dark-800">{detailPolicy.title}</h3>
            <div className="flex flex-wrap gap-2">
              <span className="px-2 py-0.5 text-xs bg-jutu-50 text-jutu-600 rounded">{detailPolicy.level}</span>
              <span className="px-2 py-0.5 text-xs bg-blue-50 text-blue-600 rounded">{detailPolicy.category}</span>
              <span className="px-2 py-0.5 text-xs bg-gray-50 text-gray-500 rounded">{detailPolicy.issuer}</span>
              <span className="px-2 py-0.5 text-xs bg-gray-50 text-gray-500 rounded">{detailPolicy.year}年</span>
              <span className="px-2 py-0.5 text-xs bg-gray-50 text-gray-500 rounded">申报窗口：{detailPolicy.deadline}</span>
              {(() => {
                const freshness = getPolicyFreshness(detailPolicy.updatedAt);
                return freshness.status !== 'unknown' ? (
                  <span className={`px-2 py-0.5 text-xs rounded border ${FRESHNESS_STYLE[freshness.status]}`}>
                    {FRESHNESS_LABEL[freshness.status]}（更新于 {detailPolicy.updatedAt}）
                  </span>
                ) : null;
              })()}
            </div>
            <div>
              <h4 className="font-medium text-dark-700 mb-1">📌 摘要</h4>
              <p className="text-gray-600">{detailPolicy.summary}</p>
            </div>
            <div>
              <h4 className="font-medium text-dark-700 mb-1">📄 核心内容</h4>
              <p className="text-gray-600">{detailPolicy.content}</p>
            </div>
            <div>
              <h4 className="font-medium text-dark-700 mb-1">✅ 申报条件</h4>
              <p className="text-gray-600">{detailPolicy.eligibility}</p>
            </div>
            <div>
              <h4 className="font-medium text-dark-700 mb-1">💰 资助</h4>
              <p className="text-gray-600">{detailPolicy.funding}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-gray-100">
              {detailPolicy.tags.map((t) => (
                <span key={t} className="px-2 py-0.5 text-xs bg-gray-50 text-gray-600 rounded border border-gray-200">{t}</span>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}