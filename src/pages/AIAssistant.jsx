import { useState, useRef, useEffect } from 'react';
import { knowledgeBase, knowledgeCategories } from '../data/knowledge.js';
import { tokenize, jaccardSimilarity } from '../utils/similarity.js';

export default function AIAssistant({ chatHistory, setChatHistory }) {
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, thinking]);

  const findAnswer = (question) => {
    const qTokens = new Set(tokenize(question));
    let bestMatch = null;
    let bestScore = 0;

    for (const item of knowledgeBase) {
      const itemTokens = new Set(tokenize(item.question + ' ' + item.answer));
      const score = jaccardSimilarity(qTokens, itemTokens);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = item;
      }
    }

    if (bestScore > 0.05 && bestMatch) {
      return bestMatch.answer;
    }

    return '抱歉，我还没有找到完全匹配的答案。你可以尝试换一种问法，或者点击下方的分类快捷问题按钮，从常见问题中找到你需要的解答。也可以把问题拆解得更具体一些，比如"如何写申报书的研究背景"比"申报书怎么写"更容易得到精确回答。';
  };

  const sendMessage = (text) => {
    const msg = text || input.trim();
    if (!msg) return;

    const userMsg = { role: 'user', content: msg, time: new Date().toISOString() };
    setChatHistory((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    setTimeout(() => {
      const answer = findAnswer(msg);
      const aiMsg = { role: 'ai', content: answer, time: new Date().toISOString() };
      setChatHistory((prev) => [...prev, aiMsg]);
      setThinking(false);
    }, 600);
  };

  const quickQuestions = (category) => {
    return knowledgeBase.filter((k) => k.category === category).slice(0, 4);
  };

  const clearHistory = () => {
    if (confirm('确定清空聊天记录？')) setChatHistory([]);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-gradient-to-r from-jutu-50 to-amber-50 rounded-xl p-4 border border-jutu-100">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-dark-800 mb-1">🤖 AI助手答疑</h2>
            <p className="text-xs text-gray-500">⚠ 本助手提供科创参考建议，具体要求请以各竞赛官方文件为准</p>
          </div>
          {chatHistory.length > 0 && (
            <button onClick={clearHistory} className="px-3 py-1 text-xs text-gray-500 bg-white rounded border border-gray-200 hover:text-red-500">清空记录</button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-soft border border-jutu-100/50 p-4">
        <h3 className="text-sm font-semibold text-dark-700 mb-3">快捷问题（点击直接提问）</h3>
        <div className="space-y-3">
          {knowledgeCategories.map((cat) => (
            <div key={cat.key}>
              <p className="text-xs text-gray-500 mb-1.5">{cat.icon} {cat.label}</p>
              <div className="flex flex-wrap gap-2">
                {quickQuestions(cat.key).map((q) => (
                  <button key={q.id} onClick={() => sendMessage(q.question)} className="px-2.5 py-1 text-xs bg-jutu-50 text-jutu-700 rounded-lg border border-jutu-100 hover:bg-jutu-100 hover:border-jutu-200 transition-all">
                    {q.question}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-soft border border-jutu-100/50 flex flex-col" style={{ height: '400px' }}>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {chatHistory.length === 0 && !thinking && (
            <div className="text-center text-gray-400 py-12">
              <p className="text-4xl mb-3">🤖</p>
              <p>向AI助手提问任何科创相关问题吧！</p>
              <p className="text-xs mt-2">选题方法、申报书写作、团队组建、答辩准备、项目管理...</p>
            </div>
          )}
          {chatHistory.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${msg.role === 'user' ? 'bg-jutu-500 text-white' : 'bg-gray-50 text-dark-700 border border-gray-100'}`}>
                {msg.role === 'ai' && <span className="text-xs text-jutu-500 block mb-1">🤖 AI助手</span>}
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
              </div>
            </div>
          ))}
          {thinking && (
            <div className="flex justify-start">
              <div className="bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-jutu-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-jutu-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-jutu-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <div className="p-3 border-t border-gray-100 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            className="input flex-1"
            placeholder="输入你的问题..."
          />
          <button onClick={() => sendMessage()} className="px-5 py-2 text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all">
            发送
          </button>
        </div>
      </div>
    </div>
  );
}
