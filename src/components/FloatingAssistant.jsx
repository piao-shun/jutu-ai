import { useState, useRef, useEffect } from 'react';
import { offlineAnswer } from '../services/offline.js';
import { hasApiKey } from '../config/ai.js';
import { runAgent } from '../services/agent.js';
import { getFollowUpSuggestions } from '../utils/followUp.js';
import { isSpeechSupported, startListening, stopListening, getIsListening } from '../utils/speech.js';

const PAGE_CONTEXT = {
  dashboard: { label: '首页', hint: '用户在首页浏览' },
  topic: { label: '选题推荐', hint: '用户在选题推荐页面，可能需要选题建议' },
  proposal: { label: '申报书', hint: '用户在申报书编辑页面，可能需要写作指导' },
  literature: { label: '文献检索', hint: '用户在文献检索页面，可能需要文献分析' },
  weekly: { label: '周报管理', hint: '用户在周报管理页面，可能需要进展总结' },
  profile: { label: '个人中心', hint: '用户在个人中心设置信息' },
};

export default function FloatingAssistant({ pageKey, userProfile, proposals }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [followUps, setFollowUps] = useState([]);
  const [pos, setPos] = useState(null);
  const [dragging, setDragging] = useState(false);
  const scrollRef = useRef(null);
  const dragRef = useRef({ startX: 0, startY: 0, moved: false });

  const ctx = PAGE_CONTEXT[pageKey] || PAGE_CONTEXT.dashboard;
  const speechSupported = isSpeechSupported();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, thinking]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const clientX = e.clientX ?? e.touches?.[0]?.clientX;
      const clientY = e.clientY ?? e.touches?.[0]?.clientY;
      if (clientX == null) return;
      const dx = clientX - dragRef.current.startX;
      const dy = clientY - dragRef.current.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragRef.current.moved = true;
      const x = Math.max(8, Math.min(window.innerWidth - 64, clientX - 28));
      const y = Math.max(8, Math.min(window.innerHeight - 64, clientY - 28));
      setPos({ x, y });
    };
    const onUp = () => {
      const wasMoved = dragRef.current.moved;
      dragRef.current.moved = false;
      setDragging(false);
      if (!wasMoved) setOpen(true);
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
    };
  }, [dragging]);

  if (pageKey === 'ai') return null;

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg || thinking) return;

    setMessages((prev) => [...prev, { role: 'user', content: msg }]);
    setInput('');
    setThinking(true);
    setFollowUps([]);

    try {
      const contextHint = `${ctx.hint}。用户专业：${userProfile?.major || '未设置'}`;
      const fullQuery = `${msg}\n（上下文：${contextHint}）`;

      if (hasApiKey()) {
        const result = await runAgent({
          query: fullQuery,
          chatHistory: messages,
          userProfile,
          onToken: (token) => {
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.role === 'ai' && last.streaming) {
                return [...prev.slice(0, -1), { ...last, content: last.content + token }];
              }
              return [...prev, { role: 'ai', content: token, streaming: true }];
            });
          },
        });
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.streaming) {
            return [...prev.slice(0, -1), { role: 'ai', content: result.content || last.content, offline: false, degraded: result.degraded }];
          }
          return [...prev, { role: 'ai', content: result.content, offline: false, degraded: result.degraded }];
        });
      } else {
        const result = await offlineAnswer(fullQuery, userProfile);
        setMessages((prev) => [...prev, {
          role: 'ai',
          content: result.content,
          images: result.images,
          offline: true,
        }]);
      }
      setFollowUps(getFollowUpSuggestions(msg));
    } catch (e) {
      if (e.code === 'STREAM_INTERRUPTED') {
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.role === 'ai' && last.streaming) {
            return [...prev.slice(0, -1), { ...last, streaming: false, interrupted: true }];
          }
          return [...prev, { role: 'ai', content: '（回复中断，未收到内容）', interrupted: true }];
        });
      } else {
        setMessages((prev) => [...prev, {
          role: 'ai',
          content: `⚠️ ${e.message}`,
          error: true,
        }]);
      }
    } finally {
      setThinking(false);
    }
  };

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
          if (isFinal) {
            setListening(false);
          }
        },
        () => setListening(false),
        (err) => {
          setListening(false);
          setMessages((prev) => [...prev, { role: 'ai', content: `⚠️ ${err}`, error: true }]);
        }
      );
    }
  };

  const onPointerDown = (e) => {
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY;
    dragRef.current = { startX: clientX, startY: clientY, moved: false };
    setDragging(true);
  };

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/20" onClick={() => setOpen(false)} />
      )}

      <div
        className={`fixed z-50 transition-all duration-300 ${
          open
            ? 'bottom-0 right-0 left-0 md:left-auto md:w-96 md:bottom-6 md:right-6 md:rounded-2xl h-[70vh] md:h-[600px] md:shadow-2xl'
            : 'w-14 h-14'
        } bg-white md:border border-t-2 border-jutu-200 rounded-t-2xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden`}
        style={(!open && pos) ? { left: pos.x, top: pos.y, bottom: 'auto', right: 'auto' } : (!open ? { bottom: '1.5rem', right: '1.5rem' } : undefined)}
      >
        {!open ? (
          <button
            onPointerDown={onPointerDown}
            onTouchStart={onPointerDown}
            className="w-14 h-14 rounded-full bg-gradient-to-br from-jutu-500 to-jutu-600 text-white shadow-warm-lg flex items-center justify-center hover:scale-110 transition-transform touch-none cursor-grab active:cursor-grabbing"
            style={{ touchAction: 'none' }}
            aria-label="拖动或点击打开AI助手"
          >
            <span className="text-2xl" aria-hidden="true">🤖</span>
          </button>
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-jutu-500 to-jutu-600 text-white">
              <div className="flex items-center gap-2">
                <span className="text-lg">🤖</span>
                <div>
                  <p className="text-sm font-semibold">炬途助手</p>
                  <p className="text-xs text-jutu-100">📍 {ctx.label} · 上下文感知</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-white/80 hover:text-white text-xl">✕</button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 bg-gray-50">
              {messages.length === 0 && !thinking && (
                <div className="text-center text-gray-400 py-8">
                  <p className="text-3xl mb-2">🤖</p>
                  <p className="text-sm">你好！我是炬途助手</p>
                  <p className="text-xs mt-1">当前在「{ctx.label}」页面，{ctx.hint}</p>
                  <div className="mt-4 space-y-2">
                    <button onClick={() => send('帮我推荐一个选题')} className="block w-full text-xs px-3 py-2 bg-white rounded-lg border border-jutu-100 text-jutu-700 hover:bg-jutu-50">
                      🎯 帮我推荐一个选题
                    </button>
                    <button onClick={() => send('申报书怎么写')} className="block w-full text-xs px-3 py-2 bg-white rounded-lg border border-jutu-100 text-jutu-700 hover:bg-jutu-50">
                      📝 申报书怎么写？
                    </button>
                    <button onClick={() => send('有哪些相关政策')} className="block w-full text-xs px-3 py-2 bg-white rounded-lg border border-jutu-100 text-jutu-700 hover:bg-jutu-50">
                      📄 有哪些相关政策？
                    </button>
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                    msg.role === 'user'
                      ? 'bg-jutu-500 text-white'
                      : 'bg-white text-dark-700 border border-gray-100'
                  }`}>
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    {msg.interrupted && (
                      <p className="mt-1 flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 text-[10px] text-red-500 bg-red-50 rounded border border-red-200">已中断</span>
                        <span className="text-[10px] text-gray-400">回复中断，点发送可重试</span>
                      </p>
                    )}
                    {msg.offline && (
                      <p className="mt-1 text-[10px] text-gray-400">离线回答</p>
                    )}
                    {msg.degraded && (
                      <p className="mt-1 text-[10px] text-gray-400">（降级回答：模型整理失败，内容来自检索结果）</p>
                    )}
                    {msg.images && msg.images.length > 0 && (
                      <div className="grid grid-cols-3 gap-1 mt-2">
                        {msg.images.slice(0, 6).map((img, ii) => (
                          <img key={ii} src={img.thumbnail || img.url} alt={img.keyword || ''} className="w-full h-16 object-cover rounded" />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {thinking && (
                <div className="flex justify-start">
                  <div className="bg-white rounded-xl px-3 py-2 border border-gray-100">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-jutu-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-jutu-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-jutu-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}

              {followUps.length > 0 && !thinking && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {followUps.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => send(s)}
                      className="px-2.5 py-1 text-xs bg-jutu-50 text-jutu-700 rounded-full border border-jutu-100 hover:bg-jutu-100 transition-all"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-2 border-t border-gray-100 flex gap-1.5 bg-white">
              {speechSupported && (
                <button
                  onClick={handleVoice}
                  className={`px-2 py-2 rounded-lg ${listening ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}
                  title="语音输入"
                >
                  {listening ? '🔴' : '🎤'}
                </button>
              )}
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && send()}
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-gray-200 focus:border-jutu-300 focus:outline-none"
                placeholder={listening ? '正在听...' : '输入问题...'}
                disabled={thinking}
              />
              <button
                onClick={() => send()}
                disabled={thinking || !input.trim()}
                className="px-4 py-2 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 disabled:opacity-40"
              >
                发送
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}