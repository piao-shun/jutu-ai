import { useState, useMemo } from 'react';
import Card from '../components/Card.jsx';
import Modal from '../components/Modal.jsx';
import { majors, fields, difficultyLevels } from '../data/majors.js';
import { topics } from '../data/topics.js';
import { getDifficultyColor } from '../utils/text.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';

export default function TopicRecommend({ favorites, onToggleFavorite, onGenerateProposal }) {
  const [selectedMajor, setSelectedMajor] = useState('');
  const [selectedFields, setSelectedFields] = useState([]);
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [detailTopic, setDetailTopic] = useState(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [hasSeenGuide, setHasSeenGuide] = useLocalStorage('topic_guide_seen', false);

  const toggleField = (field) => {
    setSelectedFields((prev) =>
      prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]
    );
  };

  const filteredTopics = useMemo(() => {
    let result = topics;
    if (showFavoritesOnly) {
      result = result.filter((t) => favorites.includes(t.id));
    } else {
      if (selectedMajor) result = result.filter((t) => t.major === selectedMajor);
      if (selectedFields.length > 0)
        result = result.filter((t) => t.fields.some((f) => selectedFields.includes(f)));
      if (selectedDifficulty) result = result.filter((t) => t.difficulty === selectedDifficulty);
    }
    return result;
  }, [selectedMajor, selectedFields, selectedDifficulty, showFavoritesOnly, favorites]);

  const resetFilters = () => {
    setSelectedMajor('');
    setSelectedFields([]);
    setSelectedDifficulty('');
    setShowFavoritesOnly(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-r from-jutu-50 to-amber-50 rounded-xl p-6 border border-jutu-100">
        <h2 className="text-xl font-bold text-dark-800 mb-1">🎯 选题推荐</h2>
        <p className="text-sm text-gray-500">选择你的专业方向、感兴趣领域和难度偏好，发现适合你的科创选题</p>
      </div>

      {!hasSeenGuide && !showFavoritesOnly && (
        <Card hover={false} className="border-2 border-jutu-200 bg-gradient-to-br from-jutu-50/50 to-white">
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">👋</span>
                <h3 className="font-bold text-dark-800">新手引导</h3>
              </div>
              <button
                onClick={() => setHasSeenGuide(true)}
                className="text-gray-400 hover:text-gray-600 text-sm"
              >
                ✕ 跳过
              </button>
            </div>
            <div className="space-y-2 text-sm text-gray-600">
              <p>📌 <b>三步找到合适选题：</b>选专业方向 → 选感兴趣领域 → 选难度偏好</p>
              <p>🌱 <b>零基础同学</b>建议先选「入门级」，技术门槛低、重在学习和体验</p>
              <p>⭐ 收藏感兴趣的选题，点击「生成申报书」可一键预填申报材料</p>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => { setSelectedDifficulty('入门级'); setHasSeenGuide(true); }}
                className="px-4 py-2 text-sm font-medium text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all"
              >
                查看入门级推荐 →
              </button>
              <button
                onClick={() => setHasSeenGuide(true)}
                className="px-4 py-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-all"
              >
                我知道了
              </button>
            </div>
          </div>
        </Card>
      )}

      {!showFavoritesOnly && (
        <Card hover={false}>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-dark-700 mb-2 block">专业方向</label>
              <div className="flex flex-wrap gap-2">
                {majors.map((m) => (
                  <button
                    key={m}
                    onClick={() => setSelectedMajor(selectedMajor === m ? '' : m)}
                    className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${
                      selectedMajor === m
                        ? 'bg-jutu-500 text-white border-jutu-500 shadow-warm'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-jutu-300 hover:text-jutu-600'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-dark-700 mb-2 block">感兴趣领域</label>
              <div className="flex flex-wrap gap-2">
                {fields.map((f) => (
                  <button
                    key={f}
                    onClick={() => toggleField(f)}
                    className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${
                      selectedFields.includes(f)
                        ? 'bg-jutu-500 text-white border-jutu-500 shadow-warm'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-jutu-300 hover:text-jutu-600'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-dark-700 mb-2 block">难度偏好</label>
              <div className="flex flex-wrap gap-2">
                {difficultyLevels.map((d) => (
                  <button
                    key={d.value}
                    onClick={() => setSelectedDifficulty(selectedDifficulty === d.value ? '' : d.value)}
                    className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${
                      selectedDifficulty === d.value
                        ? 'bg-jutu-500 text-white border-jutu-500 shadow-warm'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-jutu-300 hover:text-jutu-600'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={resetFilters}
                className="text-sm text-gray-500 hover:text-jutu-600 transition-colors"
              >
                ↻ 重置筛选
              </button>
              <span className="text-sm text-gray-500">共 <b className="text-jutu-600">{filteredTopics.length}</b> 个选题</span>
            </div>
          </div>
        </Card>
      )}

      <div className="flex items-center justify-between">
        <h3 className="font-bold text-dark-800">选题列表</h3>
        <button
          onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
          className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${
            showFavoritesOnly
              ? 'bg-amber-50 text-amber-700 border-amber-300'
              : 'bg-white text-gray-600 border-gray-200 hover:border-amber-300'
          }`}
        >
          ⭐ 仅看收藏 ({favorites.length})
        </button>
      </div>

      {filteredTopics.length === 0 ? (
        <Card hover={false} className="text-center py-12 text-gray-400">
          {showFavoritesOnly ? '还没有收藏的选题，去发现感兴趣的选题吧！' : '没有匹配的选题，试试调整筛选条件'}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTopics.map((topic) => (
            <Card key={topic.id} className="group">
              <div className="flex items-start justify-between mb-2">
                <h3
                  className="font-bold text-dark-800 group-hover:text-jutu-600 transition-colors cursor-pointer flex-1"
                  onClick={() => setDetailTopic(topic)}
                >
                  {topic.title}
                </h3>
                <button
                  onClick={() => onToggleFavorite(topic.id)}
                  className={`ml-2 text-xl transition-all ${favorites.includes(topic.id) ? 'text-amber-500 scale-110' : 'text-gray-300 hover:text-amber-400'}`}
                >
                  {favorites.includes(topic.id) ? '★' : '☆'}
                </button>
              </div>
              <p className="text-sm text-gray-500 mb-3 line-clamp-2">{topic.description}</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {topic.fields.map((f) => (
                  <span key={f} className="px-2 py-0.5 text-xs bg-jutu-50 text-jutu-700 rounded border border-jutu-100">{f}</span>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <span className={`px-2 py-0.5 text-xs rounded-full border ${getDifficultyColor(topic.difficulty)}`}>
                  {topic.difficulty}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setDetailTopic(topic)}
                    className="px-2.5 py-1 text-xs text-jutu-600 bg-jutu-50 rounded-lg border border-jutu-200 hover:bg-jutu-100 transition-all"
                  >
                    查看详情
                  </button>
                  <button
                    onClick={() => onGenerateProposal(topic)}
                    className="px-2.5 py-1 text-xs text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all"
                  >
                    生成申报书
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!detailTopic} onClose={() => setDetailTopic(null)} title="选题详情" maxWidth="max-w-3xl">
        {detailTopic && (
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-bold text-dark-800 mb-2">{detailTopic.title}</h3>
              <div className="flex flex-wrap gap-2">
                <span className={`px-2 py-0.5 text-xs rounded-full border ${getDifficultyColor(detailTopic.difficulty)}`}>
                  {detailTopic.difficulty}
                </span>
                <span className="px-2 py-0.5 text-xs bg-gray-50 text-gray-600 rounded border border-gray-200">
                  {detailTopic.major}
                </span>
                {detailTopic.fields.map((f) => (
                  <span key={f} className="px-2 py-0.5 text-xs bg-jutu-50 text-jutu-700 rounded border border-jutu-100">{f}</span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-dark-700 mb-1">📋 项目描述</h4>
              <p className="text-sm text-gray-600 leading-relaxed">{detailTopic.description}</p>
            </div>

            <div>
              <h4 className="font-semibold text-dark-700 mb-1">💡 创新点提示</h4>
              <ul className="space-y-1.5">
                {detailTopic.innovations.map((inn, i) => (
                  <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                    <span className="text-jutu-500 mt-0.5">▸</span>
                    {inn}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-dark-700 mb-1">🏆 适用竞赛</h4>
              <div className="flex flex-wrap gap-2">
                {detailTopic.competitions.map((c) => (
                  <span key={c} className="px-3 py-1 text-sm bg-amber-50 text-amber-700 rounded-lg border border-amber-200">{c}</span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-dark-700 mb-1">🛠 所需技能</h4>
              <div className="flex flex-wrap gap-2">
                {detailTopic.skills.map((s) => (
                  <span key={s} className="px-2.5 py-1 text-sm bg-gray-50 text-gray-600 rounded border border-gray-200">{s}</span>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-gray-100">
              <button
                onClick={() => onToggleFavorite(detailTopic.id)}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
                  favorites.includes(detailTopic.id)
                    ? 'bg-amber-100 text-amber-700 border border-amber-300'
                    : 'bg-white text-amber-600 border border-amber-300 hover:bg-amber-50'
                }`}
              >
                {favorites.includes(detailTopic.id) ? '★ 已收藏' : '☆ 收藏选题'}
              </button>
              <button
                onClick={() => { onGenerateProposal(detailTopic); setDetailTopic(null); }}
                className="flex-1 px-4 py-2 rounded-lg font-medium text-white bg-gradient-to-r from-jutu-500 to-jutu-600 hover:shadow-warm transition-all"
              >
                基于此选题生成申报书 →
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
