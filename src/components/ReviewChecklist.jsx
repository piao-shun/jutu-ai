import { useState } from 'react';

export default function ReviewChecklist({ review, onAiRewrite, onClose }) {
  const [resolved, setResolved] = useState(new Set());
  const [rewriting, setRewriting] = useState(null);

  if (!review) return null;

  const { checklist, totalScore, allPassed } = review;
  const unresolved = checklist.filter((item) => !resolved.has(item.id));
  const resolvedCount = checklist.length - unresolved.length;

  const toggleResolve = (id) => {
    const next = new Set(resolved);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setResolved(next);
  };

  const handleRewrite = async (item) => {
    if (!item.fieldKey || !onAiRewrite) return;
    setRewriting(item.id);
    try {
      await onAiRewrite(item.fieldKey);
      setResolved((prev) => new Set(prev).add(item.id));
    } finally {
      setRewriting(null);
    }
  };

  const allResolved = unresolved.length === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-bold text-dark-800">📋 申报书审查清单</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl" aria-label="关闭">×</button>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className={`px-2 py-1 rounded-lg font-medium ${totalScore >= 75 ? 'bg-green-50 text-green-600' : totalScore >= 60 ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'}`}>
              总分 {totalScore}
            </span>
            <span className="text-gray-500">
              {checklist.length === 0 ? '无待改项' : `${resolvedCount}/${checklist.length} 已处理`}
            </span>
          </div>
        </div>

        <div className="p-5 space-y-3">
          {allPassed && (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">✅</div>
              <p className="text-green-600 font-medium">所有审查项均通过！</p>
              <p className="text-sm text-gray-400 mt-1">申报书质量达标，可以提交</p>
            </div>
          )}

          {allResolved && !allPassed && (
            <div className="text-center py-6 bg-green-50 rounded-lg">
              <p className="text-green-600 font-medium">🎉 所有问题已处理！</p>
              <p className="text-sm text-gray-500 mt-1">建议重新核验确认达标</p>
            </div>
          )}

          {unresolved.map((item) => (
            <div
              key={item.id}
              className={`p-3 rounded-lg border ${
                item.severity === 'error' ? 'border-red-200 bg-red-50/50' : 'border-amber-200 bg-amber-50/50'
              }`}
            >
              <div className="flex items-start gap-2">
                <button
                  onClick={() => toggleResolve(item.id)}
                  className="mt-0.5 w-5 h-5 rounded border-2 border-gray-300 hover:border-jutu-400 flex-shrink-0 transition-all"
                  aria-label="标记为已处理"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-1.5 py-0.5 rounded ${item.severity === 'error' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                      {item.severity === 'error' ? '严重' : '建议'}
                    </span>
                    <span className="text-sm font-medium text-dark-700">{item.title}</span>
                  </div>
                  <p className="text-xs text-gray-500 mb-2">{item.detail}</p>
                  {item.fieldKey && onAiRewrite && (
                    <button
                      onClick={() => handleRewrite(item)}
                      disabled={rewriting === item.id}
                      className="text-xs px-2 py-1 text-jutu-600 bg-jutu-50 rounded border border-jutu-200 hover:bg-jutu-100 disabled:opacity-50 transition-all"
                    >
                      {rewriting === item.id ? '⏳ AI 重写中…' : '✨ AI 重写此字段'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {resolvedCount > 0 && (
            <div className="pt-3 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-2">已处理（{resolvedCount}）</p>
              {checklist.filter((item) => resolved.has(item.id)).map((item) => (
                <div key={item.id} className="flex items-center gap-2 py-1 text-sm text-gray-400">
                  <span className="text-green-500">✓</span>
                  <span className="line-through">{item.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 flex justify-between items-center">
          <span className="text-xs text-gray-400">
            {allResolved ? '可重新核验确认' : '逐项处理或 AI 重写'}
          </span>
          <button onClick={onClose} className="px-4 py-2 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all">
            {allResolved ? '完成' : '稍后处理'}
          </button>
        </div>
      </div>
    </div>
  );
}