import { useState, useMemo } from 'react';
import Card from '../components/Card.jsx';
import Modal from '../components/Modal.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { useUI } from '../context/UIContext.jsx';
import { defenseTypes, difficultyLevels, getRandomQuestions, scoringDimensions } from '../data/defenseQuestions.js';
import { scoreDefenseAnswer } from '../services/defenseReview.js';

const PHASES = {
  SETUP: 'setup',
  ANSWERING: 'answering',
  FEEDBACK: 'feedback',
  SUMMARY: 'summary',
};

export default function DefensePractice({ userProfile }) {
  const [records, setRecords] = useLocalStorage('jutu_defense_records', []);
  const { showToast } = useUI();

  const [phase, setPhase] = useState(PHASES.SETUP);
  const [type, setType] = useState('project');
  const [difficulty, setDifficulty] = useState('medium');
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [allScores, setAllScores] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [scoring, setScoring] = useState(false);

  const currentQuestion = questions[currentIdx];
  const totalQuestions = questions.length;

  const startDefense = () => {
    const qs = getRandomQuestions(type, difficulty, 5);
    if (qs.length === 0) {
      showToast('没有找到问题，请重试', 'error');
      return;
    }
    setQuestions(qs);
    setCurrentIdx(0);
    setAnswer('');
    setFeedback(null);
    setAllScores([]);
    setPhase(PHASES.ANSWERING);
  };

  const submitAnswer = async () => {
    if (!answer.trim()) {
      showToast('请输入你的回答', 'error');
      return;
    }
    setScoring(true);
    try {
      const result = await scoreDefenseAnswer(answer.trim(), currentQuestion);
      setFeedback(result);
      setAllScores((prev) => [...prev, { question: currentQuestion.q, answer: answer.trim(), ...result }]);
      setPhase(PHASES.FEEDBACK);
    } catch (err) {
      showToast('评分失败，请重试', 'error');
    } finally {
      setScoring(false);
    }
  };

  const nextQuestion = () => {
    if (currentIdx + 1 >= totalQuestions) {
      const avgScore = Math.round(
        allScores.reduce((sum, s) => sum + s.total, 0) / allScores.length
      );
      const record = {
        type,
        difficulty,
        date: new Date().toISOString(),
        questions: allScores,
        avgScore,
        level: avgScore >= 80 ? '优秀' : avgScore >= 60 ? '良好' : '需改进',
      };
      setRecords((prev) => [record, ...prev].slice(0, 20));
      setPhase(PHASES.SUMMARY);
    } else {
      setCurrentIdx((i) => i + 1);
      setAnswer('');
      setFeedback(null);
      setPhase(PHASES.ANSWERING);
    }
  };

  const resetDefense = () => {
    setPhase(PHASES.SETUP);
    setQuestions([]);
    setCurrentIdx(0);
    setAnswer('');
    setFeedback(null);
    setAllScores([]);
  };

  const avgScore = allScores.length > 0
    ? Math.round(allScores.reduce((s, r) => s + r.total, 0) / allScores.length)
    : 0;

  if (phase === PHASES.SETUP) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-6 text-white">
          <h1 className="text-2xl font-bold mb-2">🎤 AI 模拟答辩</h1>
          <p className="text-white/80">AI 扮演评委提问，你来回答练习，实时评分和改进建议</p>
        </div>

        <Card>
          <h2 className="text-lg font-bold mb-4">选择答辩类型</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {defenseTypes.map((t) => (
              <button
                key={t.key}
                onClick={() => setType(t.key)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  type === t.key
                    ? 'border-jutu-400 bg-jutu-50'
                    : 'border-gray-200 hover:border-jutu-300'
                }`}
              >
                <div className="text-2xl mb-1">{t.icon}</div>
                <div className="font-semibold">{t.label}</div>
                <div className="text-xs text-gray-500 mt-1">{t.desc}</div>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-bold mb-4">选择难度</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {difficultyLevels.map((d) => (
              <button
                key={d.key}
                onClick={() => setDifficulty(d.key)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  difficulty === d.key
                    ? 'border-jutu-400 bg-jutu-50'
                    : 'border-gray-200 hover:border-jutu-300'
                }`}
              >
                <div className="font-semibold">{d.label}</div>
                <div className="text-xs text-gray-500 mt-1">{d.desc}</div>
              </button>
            ))}
          </div>
        </Card>

        <div className="text-center">
          <button
            onClick={startDefense}
            className="px-8 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl font-semibold hover:shadow-lg transition-all"
          >
            🚀 开始答辩（5道题）
          </button>
        </div>

        {records.length > 0 && (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">📜 答辩记录</h2>
              <button onClick={() => setShowHistory(true)} className="text-sm text-jutu-500 hover:underline">
                查看全部 ({records.length})
              </button>
            </div>
            <div className="space-y-2">
              {records.slice(0, 3).map((r, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{defenseTypes.find((t) => t.key === r.type)?.icon}</span>
                    <div>
                      <div className="text-sm font-medium">{defenseTypes.find((t) => t.key === r.type)?.label}</div>
                      <div className="text-xs text-gray-400">{new Date(r.date).toLocaleDateString('zh-CN')}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold ${r.avgScore >= 80 ? 'text-green-600' : r.avgScore >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                      {r.avgScore}分
                    </span>
                    <span className="text-xs text-gray-400">{r.level}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Modal open={showHistory} onClose={() => setShowHistory(false)} title="答辩记录历史">
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {records.map((r, i) => (
              <div key={i} className="p-3 border border-gray-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{defenseTypes.find((t) => t.key === r.type)?.icon}</span>
                    <span className="font-medium text-sm">{defenseTypes.find((t) => t.key === r.type)?.label}</span>
                    <span className="text-xs text-gray-400">{difficultyLevels.find((d) => d.key === r.difficulty)?.label}</span>
                  </div>
                  <span className={`text-sm font-bold ${r.avgScore >= 80 ? 'text-green-600' : r.avgScore >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                    {r.avgScore}分 · {r.level}
                  </span>
                </div>
                <div className="text-xs text-gray-400 mb-2">{new Date(r.date).toLocaleString('zh-CN')}</div>
                <div className="space-y-1">
                  {r.questions.map((q, j) => (
                    <div key={j} className="text-xs">
                      <div className="text-gray-600">Q{j + 1}: {q.question}</div>
                      <div className="text-gray-400 ml-3">→ {q.total}分</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Modal>
      </div>
    );
  }

  if (phase === PHASES.ANSWERING) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-4 text-white flex items-center justify-between">
          <div>
            <span className="text-sm opacity-80">第 {currentIdx + 1} / {totalQuestions} 题</span>
            <h1 className="text-lg font-bold">{defenseTypes.find((t) => t.key === type)?.label} · {difficultyLevels.find((d) => d.key === difficulty)?.label}</h1>
          </div>
          <button onClick={resetDefense} className="px-3 py-1 bg-white/20 rounded-lg text-sm hover:bg-white/30">退出</button>
        </div>

        <ProgressBar value={((currentIdx) / totalQuestions) * 100} color="orange" />

        <Card>
          <div className="mb-4">
            <div className="text-xs text-jutu-400 mb-2">评委提问</div>
            <p className="text-lg font-medium leading-relaxed">{currentQuestion.q}</p>
          </div>

          {currentQuestion.hints && (
            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
              <div className="text-xs text-blue-600 font-medium mb-1">💡 回答提示</div>
              <ul className="text-xs text-blue-700 space-y-0.5">
                {currentQuestion.hints.map((h, i) => (
                  <li key={i}>• {h}</li>
                ))}
              </ul>
            </div>
          )}

          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="在此输入你的回答..."
            rows={8}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-jutu-300 focus:border-jutu-400 outline-none resize-none text-sm"
          />
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-400">{answer.length} 字</span>
            <button
              onClick={submitAnswer}
              disabled={!answer.trim() || scoring}
              className="px-6 py-2 bg-jutu-500 text-white rounded-lg font-medium hover:bg-jutu-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {scoring ? '⏳ 评分中...' : '提交回答'}
            </button>
          </div>
        </Card>
      </div>
    );
  }

  if (phase === PHASES.FEEDBACK) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-4 text-white">
          <h1 className="text-lg font-bold">📊 答题反馈</h1>
          <p className="text-sm text-white/80">第 {currentIdx + 1} / {totalQuestions} 题</p>
        </div>

        <Card>
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-400 mb-1">评委提问</div>
            <p className="text-sm font-medium">{currentQuestion.q}</p>
          </div>

          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-400 mb-1">你的回答</div>
            <p className="text-sm whitespace-pre-wrap">{answer}</p>
          </div>

          <div className="mb-4 p-4 bg-gradient-to-r from-jutu-50 to-orange-50 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-lg font-bold">总分：{feedback.total} 分</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                feedback.total >= 80 ? 'bg-green-100 text-green-700' :
                feedback.total >= 60 ? 'bg-yellow-100 text-yellow-700' :
                'bg-red-100 text-red-700'
              }`}>{feedback.level}</span>
            </div>
            <p className={`text-xs mb-3 ${feedback.mode === 'llm' ? 'text-green-600' : 'text-gray-400'}`}>
              {feedback.mode === 'llm' ? '🤖 AI 大模型评分（基于回答质量的真实评估）' : '📏 规则评分（字数+关键词，未配置 API Key；配置后可启用 AI 评分）'}
            </p>

            <div className="space-y-2 mb-3">
              {scoringDimensions.map((dim) => (
                <div key={dim.key}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-gray-600">{dim.label}（{dim.weight * 100}%）</span>
                    <span className="font-medium">{feedback.scores[dim.key]} 分</span>
                  </div>
                  <ProgressBar value={feedback.scores[dim.key]} color={feedback.scores[dim.key] >= 80 ? 'green' : feedback.scores[dim.key] >= 60 ? 'yellow' : 'red'} />
                </div>
              ))}
            </div>

            <div className="border-t border-gray-200 pt-3">
              <div className="text-xs font-medium text-gray-600 mb-1">💡 改进建议</div>
              <ul className="text-xs text-gray-700 space-y-1">
                {feedback.suggestions.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
              <div className="text-xs text-gray-400 mt-2 italic">⚠️ 评分仅供参考，实际答辩评分以评委判断为准</div>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={nextQuestion}
              className="px-8 py-2 bg-jutu-500 text-white rounded-lg font-medium hover:bg-jutu-600 transition-all"
            >
              {currentIdx + 1 >= totalQuestions ? '查看总结' : '下一题 →'}
            </button>
          </div>
        </Card>
      </div>
    );
  }

  if (phase === PHASES.SUMMARY) {
    const dimAverages = scoringDimensions.map((dim) => ({
      ...dim,
      avg: Math.round(allScores.reduce((s, r) => s + r.scores[dim.key], 0) / allScores.length),
    }));

    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl p-6 text-white text-center">
          <div className="text-4xl mb-2">🎉</div>
          <h1 className="text-2xl font-bold">答辩完成！</h1>
          <p className="text-white/80 mt-1">{defenseTypes.find((t) => t.key === type)?.label} · {difficultyLevels.find((d) => d.key === difficulty)?.label}</p>
        </div>

        <Card>
          <div className="text-center mb-6">
            <div className="text-5xl font-bold text-jutu-500">{avgScore}</div>
            <div className="text-sm text-gray-400">综合得分</div>
            <div className={`inline-block mt-2 px-4 py-1 rounded-full text-sm font-medium ${
              avgScore >= 80 ? 'bg-green-100 text-green-700' :
              avgScore >= 60 ? 'bg-yellow-100 text-yellow-700' :
              'bg-red-100 text-red-700'
            }`}>
              {avgScore >= 80 ? '🌟 优秀' : avgScore >= 60 ? '👍 良好' : '💪 需改进'}
            </div>
          </div>

          <div className="space-y-3 mb-6">
            <h3 className="font-semibold text-sm">各维度平均分</h3>
            {dimAverages.map((dim) => (
              <div key={dim.key}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-gray-600">{dim.label}</span>
                  <span className="font-medium">{dim.avg} 分</span>
                </div>
                <ProgressBar value={dim.avg} color={dim.avg >= 80 ? 'green' : dim.avg >= 60 ? 'yellow' : 'red'} />
              </div>
            ))}
          </div>

          <div className="space-y-2 mb-6">
            <h3 className="font-semibold text-sm">答题回顾</h3>
            {allScores.map((s, i) => (
              <div key={i} className="p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-400">第 {i + 1} 题</span>
                  <span className={`text-sm font-bold ${s.total >= 80 ? 'text-green-600' : s.total >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>{s.total}分</span>
                </div>
                <p className="text-xs text-gray-600">{s.question}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button
              onClick={resetDefense}
              className="flex-1 px-4 py-2 bg-jutu-500 text-white rounded-lg font-medium hover:bg-jutu-600 transition-all"
            >
              再来一次
            </button>
            <button
              onClick={() => setShowHistory(true)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-all"
            >
              查看历史
            </button>
          </div>
        </Card>

        <Modal open={showHistory} onClose={() => setShowHistory(false)} title="答辩记录历史">
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {records.map((r, i) => (
              <div key={i} className="p-3 border border-gray-200 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{defenseTypes.find((t) => t.key === r.type)?.label}</span>
                  <span className="text-sm font-bold">{r.avgScore}分</span>
                </div>
                <div className="text-xs text-gray-400">{new Date(r.date).toLocaleString('zh-CN')}</div>
              </div>
            ))}
          </div>
        </Modal>
      </div>
    );
  }

  return null;
}