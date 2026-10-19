import { useState, useRef, useEffect } from 'react';
import { knowledgeBase, knowledgeCategories } from '../data/knowledge.js';
import { runAgent } from '../services/agent.js';
import { offlineAnswer } from '../services/offline.js';
import { hasApiKey, getConfig, saveConfig, applyProvider, PROVIDERS } from '../config/ai.js';
import { useUI } from '../context/UIContext.jsx';
import { getFollowUpSuggestions } from '../utils/followUp.js';
import { isSpeechSupported, startListening, stopListening } from '../utils/speech.js';
import Modal from '../components/Modal.jsx';

const TOOL_LABELS = {
  search_topics: { icon: '🎯', label: '搜索选题' },
  search_literature: { icon: '📚', label: '搜索文献' },
  get_competitions: { icon: '🏆', label: '获取竞赛' },
  generate_proposal_outline: { icon: '📝', label: '生成申报大纲' },
  analyze_novelty: { icon: '🔍', label: '查重分析' },
  get_majors_and_fields: { icon: '📋', label: '获取专业列表' },
  search_policy: { icon: '📄', label: '政策检索' },
  search_image: { icon: '🖼', label: '图片搜索' },
  offline_rag: { icon: '🧠', label: '本地知识检索' },
};

export default function AIAssistant({ chatHistory, setChatHistory, userProfile }) {
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [toolCalls, setToolCalls] = useState([]);
  const [currentPhase, setCurrentPhase] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [provider, setProvider] = useState(getConfig().provider || 'deepseek');
  const [mode, setMode] = useState(hasApiKey() ? 'ai' : 'offline');
  const { confirm } = useUI();
  const [followUps, setFollowUps] = useState([]);
  const [listening, setListening] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const messagesEndRef = useRef(null);
  const speechSupported = isSpeechSupported();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, thinking, streamingText]);

  const sendOffline = async (msg) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    try {
      const result = await offlineAnswer(msg, userProfile);
      const aiMsg = {
        role: 'ai',
        content: result.content,
        time: new Date().toISOString(),
        sources: result.sources,
        toolsUsed: result.toolsUsed,
        images: result.images,
        offline: true,
      };
      setChatHistory((prev) => [...prev, aiMsg]);
      setFollowUps(getFollowUpSuggestions(msg));
    } catch (e) {
      setChatHistory((prev) => [...prev, {
        role: 'ai',
        content: `⚠️ 处理出错：${e.message}`,
        time: new Date().toISOString(),
        error: true,
      }]);
    }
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
    setFollowUps([]);

    if (mode === 'offline' || !hasApiKey()) {
      try {
        await sendOffline(msg);
      } finally {
        setThinking(false);
        setStreamingText('');
        setToolCalls([]);
        setCurrentPhase('');
      }
      return;
    }

    try {
      const result = await runAgent({
        query: msg,
        chatHistory: [...chatHistory, userMsg],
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
      setFollowUps(getFollowUpSuggestions(msg));
    } catch (e) {
      if (e.shouldFallback || e.message === 'NO_API_KEY') {
        setToolCalls([]);
        setCurrentPhase('');
        setStreamingText('');
        try {
          const result = await offlineAnswer(msg, userProfile);
          const aiMsg = {
            role: 'ai',
            content: `💡 ${e.message}\n\n──────────\n\n${result.content}`,
            time: new Date().toISOString(),
            sources: result.sources,
            toolsUsed: result.toolsUsed,
            offline: true,
            fallback: true,
          };
          setChatHistory((prev) => [...prev, aiMsg]);
        } catch (fallbackErr) {
          setChatHistory((prev) => [...prev, {
            role: 'ai',
            content: `⚠️ 离线模式也出错了：${fallbackErr.message}`,
            time: new Date().toISOString(),
            error: true,
          }]);
        }
      } else {
        setChatHistory((prev) => [...prev, {
          role: 'ai',
          content: `⚠️ ${e.message}`,
          time: new Date().toISOString(),
          error: true,
        }]);
      }
    } finally {
      setThinking(false);
      setStreamingText('');
      setToolCalls([]);
      setCurrentPhase('');
    }
  };

  const saveApiKey = () => {
    const trimmed = apiKeyInput.trim();
    if (!trimmed) { showToast('请输入 API Key', 'error'); return; }
    saveConfig({ apiKey: trimmed });
    setApiKeyInput('');
    setShowSettings(false);
    setMode('ai');
  };

  const removeApiKey = () => {
    saveConfig({ apiKey: '' });
    setMode('offline');
  };

  const switchProvider = (id) => {
    applyProvider(id);
    setProvider(id);
  };

  const quickQuestions = (category) => knowledgeBase.filter((k) => k.category === category).slice(0, 3);
  const clearHistory = async () => { const ok = await confirm('确定清空聊天记录？'); if (ok) setChatHistory([]); };

  const handleVoice = () => {
    if (!speechSupported) return;
    if (listening) {
      stopListening();
      setListening(false);
    } else {
      setListening(true);
      startListening(
        (text, isFinal) => {
          setInput(text);
          if (isFinal) setListening(false);
        },
        () => setListening(false),
        () => setListening(false)
      );
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-gradient-to-r from-jutu-50 to-amber-50 rounded-xl p-4 border border-jutu-100">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-dark-800 mb-1">🤖 炬途智能体</h2>
            <p className="text-xs text-gray-500">
              {mode === 'ai' && hasApiKey()
                ? '✅ AI增强模式 · 大模型 + RAG + 工具调用'
                : '✅ 智能问答模式 · 本地知识库 + RAG检索（无需API Key）'}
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
          <h3 className="text-sm font-semibold text-dark-700">AI 模式设置</h3>
          <div className="mb-3">
            <label className="text-sm font-medium text-dark-700 mb-1 block">模型端点</label>
            <select
              value={provider}
              onChange={(e) => switchProvider(e.target.value)}
              className="input"
            >
              {Object.entries(PROVIDERS).map(([id, p]) => (
                <option key={id} value={id}>{p.label}</option>
              ))}
            </select>
            <p className="text-xs text-gray-400 mt-1">
              当前：{PROVIDERS[provider].keyHint}
            </p>
          </div>
          <div className="bg-jutu-50 rounded-lg p-3 text-xs text-jutu-700 space-y-1">
            <p>✅ <b>智能问答模式</b>（默认）：无需API Key，基于本地知识库+RAG检索，开箱即用</p>
            <p>🚀 <b>AI增强模式</b>（可选）：接入{PROVIDERS[provider]?.label || '大模型'}，支持工具调用+任务规划+反思闭环</p>
          </div>
          {hasApiKey() ? (
            <div className="space-y-2">
              <p className="text-xs text-green-600">✅ 已配置 {PROVIDERS[provider]?.label || '模型'} API Key（{getConfig().apiKey.slice(0, 8)}...），当前为AI增强模式</p>
              <button onClick={removeApiKey} className="px-4 py-1.5 text-sm text-red-600 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100">移除 API Key（切换到智能问答模式）</button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-gray-500">输入 {PROVIDERS[provider]?.label || '模型'} API Key 启用 AI 增强模式（可选）：</p>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="input"
                placeholder="sk-...（留空则使用智能问答模式）"
              />
              <div className="flex gap-2">
                <button onClick={saveApiKey} className="px-4 py-1.5 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600">保存并启用AI增强</button>
                <a href={PROVIDERS[provider]?.keyUrl || '#'} target="_blank" rel="noopener" className="px-4 py-1.5 text-sm text-jutu-600 bg-jutu-50 rounded-lg border border-jutu-200 hover:bg-jutu-100">获取 API Key →</a>
              </div>
            </div>
          )}
        </div>
          {hasApiKey() ? (
            <div className="space-y-2">
              <p className="text-xs text-green-600">✅ 已配置 API Key ({getConfig().apiKey.slice(0, 8)}...)，当前为AI增强模式</p>
              <button onClick={removeApiKey} className="px-4 py-1.5 text-sm text-red-600 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100">移除 API Key（切换到智能问答模式）</button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-gray-500">输入 DeepSeek API Key 启用 AI 增强模式（可选）：</p>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="input"
                placeholder="sk-...（留空则使用智能问答模式）"
              />
              <div className="flex gap-2">
                <button onClick={saveApiKey} className="px-4 py-1.5 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600">保存并启用AI增强</button>
                <a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener" className="px-4 py-1.5 text-sm text-jutu-600 bg-jutu-50 rounded-lg border border-jutu-200 hover:bg-jutu-100">获取 API Key →</a>
              </div>
            </div>
          )}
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
          <div>
            <p className="text-xs text-gray-500 mb-1.5">📋 政策查询</p>
            <div className="flex flex-wrap gap-2">
              {['大创项目怎么申报', '创业有哪些补贴', '专利申请有资助吗', '挑战杯竞赛规则', '大学生创业税收优惠'].map((q) => (
                <button key={q} onClick={() => sendMessage(q)} className="px-2.5 py-1 text-xs bg-jutu-50 text-jutu-700 rounded-lg border border-jutu-100 hover:bg-jutu-100 hover:border-jutu-200 transition-all">
                  {q}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1.5">🖼 图片搜索</p>
            <div className="flex flex-wrap gap-2">
              {['查找人工智能图片', '查找创新创业图片', '查找科技竞赛图片', '查找团队合作图片'].map((q) => (
                <button key={q} onClick={() => sendMessage(q)} className="px-2.5 py-1 text-xs bg-jutu-50 text-jutu-700 rounded-lg border border-jutu-100 hover:bg-jutu-100 hover:border-jutu-200 transition-all">
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-soft border border-jutu-100/50 flex flex-col" style={{ height: '400px' }}>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {chatHistory.length === 0 && !thinking && (
            <div className="text-center text-gray-400 py-12">
              <p className="text-4xl mb-3">🤖</p>
              <p>向炬途智能体提问任何科创问题！</p>
              <p className="text-xs mt-2">选题规划 · 申报书撰写 · 文献检索 · 查重分析 · 答辩准备...</p>
              <p className="text-xs mt-2 text-jutu-500">
                {mode === 'ai' && hasApiKey() ? '当前：AI增强模式' : '当前：智能问答模式（无需API Key）'}
              </p>
            </div>
          )}
          {chatHistory.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${msg.role === 'user' ? 'bg-jutu-500 text-white' : 'bg-gray-50 text-dark-700 border border-gray-100'}`}>
                {msg.role === 'ai' && (
                  <span className="text-xs text-jutu-500 block mb-1">
                    🤖 炬途智能体 {msg.offline ? '📚' : ''}{msg.fallback ? '（已降级）' : ''}{msg.error ? '❌' : ''}
                  </span>
                )}
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                {msg.images && msg.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    {msg.images.map((img, ii) => (
                      <div key={ii} className="block rounded-lg overflow-hidden border border-gray-200 hover:border-jutu-300 transition-all cursor-pointer" onClick={() => setPreviewImage(img)}>
                        <img src={img.thumbnail || img.url} alt={img.keyword || '搜索图片'} className="w-full h-24 object-cover" />
                      </div>
                    ))}
                  </div>
                )}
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
          {followUps.length > 0 && !thinking && (
            <div className="flex flex-wrap gap-2 pt-2">
              {followUps.map((s, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(s)}
                  className="px-3 py-1.5 text-xs bg-jutu-50 text-jutu-700 rounded-full border border-jutu-100 hover:bg-jutu-100 hover:border-jutu-200 transition-all"
                >
                  💡 {s}
                </button>
              ))}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <div className="p-3 border-t border-gray-100 flex gap-2">
          {speechSupported && (
            <button
              onClick={handleVoice}
              disabled={thinking}
              className={`px-3 py-2 rounded-lg transition-all disabled:opacity-50 ${listening ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}
              title="语音输入"
              aria-label={listening ? '停止语音输入' : '开始语音输入'}
            >
              <span aria-hidden="true">{listening ? '🔴' : '🎤'}</span>
            </button>
          )}
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !thinking) { e.preventDefault(); sendMessage(); } }}
            className="input flex-1"
            placeholder={listening ? '正在听...' : '输入你的问题...'}
            disabled={thinking}
          />
          <button onClick={() => sendMessage()} disabled={thinking} className="px-5 py-2 text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all disabled:opacity-50">
            {thinking ? '思考中...' : '发送'}
          </button>
        </div>
      </div>

      <Modal open={!!previewImage} onClose={() => setPreviewImage(null)} title="图片预览" maxWidth="max-w-3xl">
        {previewImage && (
          <div className="text-center">
            <img src={previewImage.url} alt={previewImage.keyword || '图片预览'} className="max-w-full max-h-[70vh] mx-auto rounded-lg" />
            <p className="text-sm text-gray-500 mt-3">
              {previewImage.keyword} · 来源：{previewImage.source === 'svg' ? '程序生成示意图' : previewImage.source || '图库'}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              ⚠️ 这是示意图，正式提交请替换为项目真实照片
            </p>
          </div>
        )}
      </Modal>

    </div>
  );
}
