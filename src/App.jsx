import { useState, useRef, lazy, Suspense } from 'react';
import FlameLogo from './components/FlameLogo.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import FloatingAssistant from './components/FloatingAssistant.jsx';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { useHashRoute } from './hooks/useHashRoute.js';
import { useUI } from './context/UIContext.jsx';
import { downloadJSON, importData, clearAllData, STORAGE_KEYS } from './utils/export.js';

// P0-2 代码分割：每个页面单独 chunk，首屏只加载当前路由需要的代码
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const TopicRecommend = lazy(() => import('./pages/TopicRecommend.jsx'));
const ProposalGenerator = lazy(() => import('./pages/ProposalGenerator.jsx'));
const BusinessPlan = lazy(() => import('./pages/BusinessPlan.jsx'));

const LiteratureSearch = lazy(() => import('./pages/LiteratureSearch.jsx'));
const WeeklyReport = lazy(() => import('./pages/WeeklyReport.jsx'));
const AIAssistant = lazy(() => import('./pages/AIAssistant.jsx'));
const DefensePractice = lazy(() => import('./pages/DefensePractice.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

const MAX_CHAT_HISTORY = 50;

const NAV_ITEMS = [
  { key: 'dashboard', label: '首页', icon: '🏠' },
  { key: 'topic', label: '选题推荐', icon: '🎯' },
  { key: 'proposal', label: '申报书', icon: '📝' },
  { key: 'bp', label: '商业计划', icon: '📋' },

  { key: 'literature', label: '文献检索', icon: '📚' },
  { key: 'weekly', label: '周报管理', icon: '📊' },
  { key: 'defense', label: '模拟答辩', icon: '🎤' },
  { key: 'ai', label: 'AI助手', icon: '🤖' },
  { key: 'profile', label: '个人中心', icon: '👤' },
];

export default function App() {
  const [activePage, navigateHash] = useHashRoute();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prefillTopic, setPrefillTopic] = useState(null);
  const { showToast, confirm } = useUI();

  const [favoriteTopics, setFavoriteTopics, , errFavTopics] = useLocalStorage('jutu_favorite_topics', []);
  const [proposals, setProposals, , errProposals] = useLocalStorage('jutu_proposals', []);
  const [proposalDrafts, setProposalDrafts, , errDrafts] = useLocalStorage('jutu_proposal_drafts', null);
  const [favoriteLiteratures, setFavoriteLiteratures, , errFavLit] = useLocalStorage('jutu_favorite_literatures', []);
  const [weeklyReports, setWeeklyReports, , errWeekly] = useLocalStorage('jutu_weekly_reports', []);
  const [chatHistory, setChatHistoryRaw, , errChat] = useLocalStorage('jutu_chat_history', []);
  const [userProfile, setUserProfile, , errProfile] = useLocalStorage('jutu_user_profile', {
    name: '', school: '', major: '', grade: '', studentId: '',
    interests: [], experiences: [],
  });

  const hasStorageError = [errFavTopics, errProposals, errDrafts, errFavLit, errWeekly, errChat, errProfile].some(Boolean);

  const setChatHistory = (updater) => {
    setChatHistoryRaw((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return next.length > MAX_CHAT_HISTORY ? next.slice(-MAX_CHAT_HISTORY) : next;
    });
  };

  const fileInputRef = useRef(null);

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      e.target.value = '';
      let payload;
      try {
        payload = JSON.parse(ev.target.result);
      } catch {
        showToast('导入失败：文件不是合法 JSON', 'error');
        return;
      }
      // 导入前必须弹确认：让用户明确知道会覆盖多少项数据
      const n = Object.keys(payload.data || {}).filter((k) => STORAGE_KEYS.includes(k)).length;
      if (n === 0) {
        showToast('备份文件里没有可导入的数据', 'error');
        return;
      }
      const ok = await confirm(`即将用这份备份覆盖本机 ${n} 项数据，原有内容会被替换且无法撤销。继续？`);
      if (!ok) return;
      try {
        const { imported, skipped, isV1 } = importData(ev.target.result);
        const skipNote = skipped.length > 0 ? `，跳过 ${skipped.length} 个无关键` : '';
        const v1Note = isV1 ? '（旧版备份，已兼容导入）' : '';
        showToast(`导入成功，恢复了 ${imported} 项数据${skipNote}${v1Note}`, 'success');
        setTimeout(() => window.location.reload(), 1500);
      } catch (err) {
        showToast(`导入失败：${err.message}`, 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleClearData = async () => {
    // P2：清空数据加二次确认——必须手输"删除"两个字才能执行，防误触
    const answer = window.prompt('此操作将清空所有数据且无法撤销。\n确认请输入：删除');
    if (answer !== '删除') {
      showToast('未输入确认词，已取消清空', 'info');
      return;
    }
    clearAllData();
    window.location.reload();
  };

  const stats = {
    favoriteTopics: favoriteTopics.length,
    proposals: proposals.length,
    favoriteLiteratures: favoriteLiteratures.length,
    weeklyReports: weeklyReports.length,
  };

  const toggleFavoriteTopic = (id) => {
    setFavoriteTopics(favoriteTopics.includes(id) ? favoriteTopics.filter((x) => x !== id) : [...favoriteTopics, id]);
  };

  const toggleFavoriteLiterature = (id) => {
    setFavoriteLiteratures(favoriteLiteratures.includes(id) ? favoriteLiteratures.filter((x) => x !== id) : [...favoriteLiteratures, id]);
  };

  const handleGenerateProposal = (topic) => {
    setPrefillTopic(topic);
    navigateHash('proposal');
  };

  const navigate = (key) => {
    navigateHash(key);
    setMobileMenuOpen(false);
    if (key !== 'proposal') setPrefillTopic(null);
  };

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard onNavigate={navigate} stats={stats} />;
      case 'topic':
        return <TopicRecommend favorites={favoriteTopics} onToggleFavorite={toggleFavoriteTopic} onGenerateProposal={handleGenerateProposal} />;
      case 'proposal':
        return <ProposalGenerator proposals={proposals} setProposals={setProposals} drafts={proposalDrafts} setDrafts={setProposalDrafts} prefillTopic={prefillTopic} />;
      case 'bp':
        return <BusinessPlan />;

      case 'literature':
        return <LiteratureSearch />;
      case 'weekly':
        return <WeeklyReport reports={weeklyReports} setReports={setWeeklyReports} />;
      case 'defense':
        return <DefensePractice userProfile={userProfile} />;
      case 'ai':
        return <AIAssistant chatHistory={chatHistory} setChatHistory={setChatHistory} userProfile={userProfile} />;
      case 'profile':
        return <Profile profile={userProfile} setProfile={setUserProfile} stats={stats} />;
      default:
        return <NotFound />;
    }
  };

  return (
    <ErrorBoundary>
    <div className="min-h-screen flex flex-col md:flex-row">
      <header className="md:w-56 md:flex-shrink-0 bg-gradient-to-b from-dark-800 to-dark-900 text-white flex flex-col">
        <div className="p-4 flex items-center justify-between md:justify-start gap-3">
          <div className="flex items-center gap-2.5">
            <FlameLogo size={32} />
            <div>
              <h1 className="text-lg font-bold leading-tight">炬途</h1>
              <p className="text-xs text-jutu-300">AI校园科创方案助手</p>
            </div>
          </div>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden text-white" aria-label={mobileMenuOpen ? '关闭菜单' : '打开菜单'}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {mobileMenuOpen ? <path d="M18 6L6 18M6 6l12 12" /> : <path d="M3 12h18M3 6h18M3 18h18" />}
            </svg>
          </button>
        </div>

        <nav className={`flex-1 px-2 pb-4 ${mobileMenuOpen ? 'block' : 'hidden md:block'}`}>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              onClick={() => navigate(item.key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all mb-0.5 ${
                activePage === item.key
                  ? 'bg-gradient-to-r from-jutu-500 to-jutu-600 text-white shadow-warm'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-jutu-300 italic hidden sm:block">炬火引路，奔赴征途</p>
            <ThemeToggle />
          </div>
          <div className="flex gap-1.5 mt-2">
            <button
              onClick={downloadJSON}
              className="flex-1 px-2 py-1 text-xs text-gray-400 hover:text-jutu-400 border border-white/10 rounded-lg hover:border-jutu-400/30 transition-all"
            >
              ⬇ 导出
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 px-2 py-1 text-xs text-gray-400 hover:text-jutu-400 border border-white/10 rounded-lg hover:border-jutu-400/30 transition-all"
            >
              ⬆ 导入
            </button>
            <button
              onClick={handleClearData}
              className="flex-1 px-2 py-1 text-xs text-gray-400 hover:text-red-400 border border-white/10 rounded-lg hover:border-red-400/30 transition-all"
            >
              🗑 清空
            </button>
          </div>
          <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
        <div className="max-w-6xl mx-auto">
          {activePage !== 'dashboard' && (
            <div className="md:hidden flex items-center gap-3 mb-4 pb-3 border-b border-gray-200">
              <button
                onClick={() => navigate('dashboard')}
                className="flex items-center gap-1 px-3 py-1.5 text-sm text-jutu-600 bg-jutu-50 rounded-lg hover:bg-jutu-100 transition-all"
                aria-label="返回首页"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                返回
              </button>
              <span className="text-sm font-medium text-gray-600">
                {NAV_ITEMS.find((n) => n.key === activePage)?.icon} {NAV_ITEMS.find((n) => n.key === activePage)?.label}
              </span>
            </div>
          )}
          {hasStorageError && (
            <div className="mb-4 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-700 flex items-center gap-2">
              <span>⚠️</span>
              <span>本地存储空间不足，部分数据可能无法保存。建议导出备份后清理旧数据。</span>
            </div>
          )}
          <Suspense fallback={<div className="p-8 text-center text-gray-400 animate-pulse">加载中…</div>}>
            {renderPage()}
          </Suspense>
        </div>
      </main>
      </div>
      <FloatingAssistant pageKey={activePage} userProfile={userProfile} proposals={proposals} />

    </ErrorBoundary>
  );
}
