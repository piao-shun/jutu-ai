import { useState, useRef, useEffect } from 'react';
import { knowledgeBase, knowledgeCategories } from '../data/knowledge.js';
import { tokenize, jaccardSimilarity } from '../utils/similarity.js';
import { runAgent } from '../services/agent.js';
import { hasApiKey, getConfig, saveConfig } from '../config/ai.js';

const TOOL_LABELS = {
  search_topics: { icon: '🎯', label: '搜索选题' },
  search_literature: { icon: '📚', label: '搜索文献' },
  get_competitions: { icon: '🏆', label: '获取竞赛' },
  generate_proposal_outline: { icon: '📝', label: '生成申报大纲' },
  analyze_novelty: { icon: '🔍', label: '查重分析' },
  get_majors_and_fields: { icon: '📋', label: '获取专业列表' },
};

export default function AIAssistant({ chatHistory, setChatHistory, userProfile }) {
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [toolCalls, setToolCalls] = useState([]);
  const [currentPhase, setCurrentPhase] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const messagesEndRef = useRef(null);

  const hasKey = hasApiKey();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, thinking, streamingText]);

  const findAnswerLocal = (question) => {
    const qTokens = new Set(tokenize(question));
    let bestMatch = null;
    let bestScore = 0;
    for (const item of knowledgeBase) {
      const itemTokens = new Set(tokenize(item.question + ' ' + item.answer));
      const score = jaccardSimilarity(qTokens, itemTokens);
      if (score > bestScore) { bestScore = score; bestMatch = item; }
    }
    if (bestScore > 0.05 && bestMatch) return bestMatch.answer;
    return '抱歉，我还没有找到完全匹配的答案。你可以尝试换一种问法，或者点击下方的分类快捷问题按钮。';
  };

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg) return;

    const userMsg = { role: 'user', content: msg, time: new Date().toISOString() };
    setChatHistory((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);
    setStreamingText('');
    setToolCalls([]);
    setCurrentPhase('');

    if (!hasKey) {
      setTimeout(() => {
        const answer = findAnswerLocal(msg);
        const aiMsg = { role: 'ai', content: answer, time: new Date().toISOString(), fallback: true };
        setChatHistory((prev) => [...prev, aiMsg]);
        setThinking(false);
      }, 600);
      return;
    }

    try {
      const result = await runAgent({
        query: msg,
        chatHistory,
        userProfile,
        onToken: (token) => setStreamingText((prev) => prev + token),
        onToolCall: (tc) => {
          setToolCalls((prev) => [...prev, { ...tc, status: 'running' }]);
        },
        onToolResult: (tr) => {
          setToolCalls((prev) => prev.map((t) => (t.name === tr.name && t.status === 'running' ? { ...t, status: 'done', result: tr.result } : t)));
        },
        onStep: (step) => {
          const phases = { thinking: '🧠 AI 思考中...', reflecting: '🔍 AI 反思中...', summarizing: '📝 整理结果...' };
          setCurrentPhase(phases[step.phase] || '');
        },
      });

      const aiMsg = {
        role: 'ai',
        content: result.content,
        time: new Date().toISOString(),
        sources: result.sources,
        toolsUsed: result.toolsUsed,
        reflection: result.reflection,
      };
      setChatHistory((prev) => [...prev, aiMsg]);
    } catch (e) {
      const errorMsg = e.message === 'NO_API_KEY'
        ? '⚠️ 请先配置 API Key（点击右上角设置按钮）'
        : `⚠️ 出错了：${e.message}`;
      setChatHistory((prev) => [...prev, { role: 'ai', content: errorMsg, time: new Date().toISOString(), error: true }]);
    } finally {
      setThinking(false);
      setStreamingText('');
      setToolCalls([]);
      setCurrentPhase('');
    }
  };

  const saveApiKey = () => {
    saveConfig({ apiKey: apiKeyInput.trim() });
    setApiKeyInput('');
    setShowSettings(false);
    window.location.reload();
  };

  const quickQuestions = (category) => knowledgeBase.filter((k) => k.category === category).slice(0, 3);
  const clearHistory = () => { if (confirm('确定清空聊天记录？')) setChatHistory([]); };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-gradient-to-r from-jutu-50 to-amber-50 rounded-xl p-4 border border-jutu-100">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-dark-800 mb-1">🤖 炬途智能体</h2>
            <p className="text-xs text-gray-500">
              {hasKey
                ? '✅ 已接入大模型 · 支持工具调用 · RAG 知识检索 · 任务规划'
                : '⚠️ 未配置 API Key，当前为离线模式（关键词匹配）'}
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowSettings(!showSettings)} className="px-3 py-1 text-xs text-gray-500 bg-white rounded border border-gray-200 hover:text-jutu-600">⚙ 设置</button>
            {chatHistory.length > 0 && (
              <button onClick={clearHistory} className="px-3 py-1 text-xs text-gray-500 bg-white rounded border border-gray-200 hover:text-red-500">清空</button>
            )}
          </div>
        </div>
      </div>

      {showSettings && (
        <div className="bg-white rounded-xl shadow-soft border border-jutu-100/50 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-dark-700">DeepSeek API 配置</h3>
          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            className="input"
            placeholder="输入 DeepSeek API Key (sk-...)"
          />
          <div className="flex gap-2">
            <button onClick={saveApiKey} className="px-4 py-1.5 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600">保存</button>
            <a href="https://platform.deepseek.com" target="_blank" rel="noopener" className="px-4 py-1.5 text-sm text-jutu-600 bg-jutu-50 rounded-lg border border-jutu-200 hover:bg-jutu-100">获取 API Key →</a>
          </div>
          {hasKey && <p className="text-xs text-green-600">✅ 已配置 (Key: {getConfig().apiKey.slice(0, 8)}...)</p>}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-soft border border-jutu-100/50 p-4">
        <h3 className="text-sm font-semibold text-dark-700 mb-3">快捷问题</h3>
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
              <p>{hasKey ? '向炬途智能体提问任何科创问题！' : '配置 API Key 后将获得真正的 AI 智能问答体验'}</p>
              <p className="text-xs mt-2">选题规划 · 申报书撰写 · 文献检索 · 查重分析 · 答辩准备...</p>
            </div>
          )}
          {chatHistory.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${msg.role === 'user' ? 'bg-jutu-500 text-white' : 'bg-gray-50 text-dark-700 border border-gray-100'}`}>
                {msg.role === 'ai' && <span className="text-xs text-jutu-500 block mb-1">🤖 炬途智能体 {msg.fallback ? '(离线)' : ''}{msg.error ? '❌' : ''}</span>}
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-gray-100">
                    {msg.toolsUsed.map((t, ti) => (
                      <span key={ti} className="px-1.5 py-0.5 text-xs bg-jutu-50 text-jutu-600 rounded border border-jutu-100">
                        {TOOL_LABELS[t]?.icon || '🔧'} {TOOL_LABELS[t]?.label || t}
                      </span>
                    ))}
                  </div>
                )}
                {msg.sources && msg.sources.length > 0 && (
                  <details className="mt-2 pt-2 border-t border-gray-100">
                    <summary className="text-xs text-gray-400 cursor-pointer">📎 知识来源 ({msg.sources.length})</summary>
                    <div className="mt-1 space-y-0.5">
                      {msg.sources.slice(0, 5).map((s, si) => (
                        <p key={si} className="text-xs text-gray-500">· [{s.type}] {s.title} (相关度 {s.relevance})</p>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            </div>
          ))}
          {thinking && (
            <div className="flex justify-start">
              <div className="max-w-[85%] bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100 space-y-2">
                {toolCalls.map((tc, ti) => (
                  <div key={ti} className="flex items-center gap-2 text-xs">
                    <span>{TOOL_LABELS[tc.name]?.icon || '🔧'}</span>
                    <span className={tc.status === 'done' ? 'text-green-600' : 'text-jutu-600'}>
                      {TOOL_LABELS[tc.name]?.label || tc.name} {tc.status === 'done' ? '✓' : '...'}
                    </span>
                  </div>
                ))}
                {currentPhase && <p className="text-xs text-jutu-500">{currentPhase}</p>}
                {streamingText ? (
                  <p className="text-sm whitespace-pre-wrap leading-relaxed text-dark-700">{streamingText}<span className="inline-block w-1 h-4 bg-jutu-400 animate-pulse ml-0.5" /></p>
                ) : (
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-jutu-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-jutu-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-jutu-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                )}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <div className="p-3 border-t border-gray-100 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !thinking && sendMessage()}
            className="input flex-1"
            placeholder={hasKey ? "输入你的问题，AI 会自动调用工具..." : "输入问题（离线模式）..."}
            disabled={thinking}
          />
          <button onClick={() => sendMessage()} disabled={thinking} className="px-5 py-2 text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all disabled:opacity-50">
            {thinking ? '思考中...' : '发送'}
          </button>
        </div>
      </div>
    </div>
  );
}
