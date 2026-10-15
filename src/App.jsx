import { useState } from 'react';
import FlameLogo from './components/FlameLogo.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import Dashboard from './pages/Dashboard.jsx';
import TopicRecommend from './pages/TopicRecommend.jsx';
import ProposalGenerator from './pages/ProposalGenerator.jsx';
import LiteratureSearch from './pages/LiteratureSearch.jsx';
import WeeklyReport from './pages/WeeklyReport.jsx';
import AIAssistant from './pages/AIAssistant.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';
import FloatingAssistant from './components/FloatingAssistant.jsx';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { downloadJSON } from './utils/export.js';

const NAV_ITEMS = [
  { key: 'dashboard', label: '首页', icon: '🏠' },
  { key: 'topic', label: '选题推荐', icon: '🎯' },
  { key: 'proposal', label: '申报书', icon: '📝' },
  { key: 'literature', label: '文献检索', icon: '📚' },
  { key: 'weekly', label: '周报管理', icon: '📊' },
  { key: 'ai', label: 'AI助手', icon: '🤖' },
  { key: 'profile', label: '个人中心', icon: '👤' },
];

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prefillTopic, setPrefillTopic] = useState(null);

  const [favoriteTopics, setFavoriteTopics] = useLocalStorage('jutu_favorite_topics', []);
  const [proposals, setProposals] = useLocalStorage('jutu_proposals', []);
  const [proposalDrafts, setProposalDrafts] = useLocalStorage('jutu_proposal_drafts', null);
  const [favoriteLiteratures, setFavoriteLiteratures] = useLocalStorage('jutu_favorite_literatures', []);
  const [weeklyReports, setWeeklyReports] = useLocalStorage('jutu_weekly_reports', []);
  const [chatHistory, setChatHistory] = useLocalStorage('jutu_chat_history', []);
  const [userProfile, setUserProfile] = useLocalStorage('jutu_user_profile', {
    name: '', school: '', major: '', grade: '', studentId: '',
    interests: [], experiences: [],
  });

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
    setActivePage('proposal');
  };

  const navigate = (key) => {
    setActivePage(key);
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
      case 'literature':
        return <LiteratureSearch favorites={favoriteLiteratures} onToggleFavorite={toggleFavoriteLiterature} />;
      case 'weekly':
        return <WeeklyReport reports={weeklyReports} setReports={setWeeklyReports} />;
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
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden text-white">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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

        <div className="p-4 border-t border-white/10 hidden md:block">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-jutu-300 italic">炬火引路，奔赴征途</p>
            <ThemeToggle />
          </div>
          <p className="text-xs text-gray-500 text-center">一束微光亦可燎原</p>
          <button
            onClick={downloadJSON}
            className="w-full mt-2 px-2 py-1 text-xs text-gray-400 hover:text-jutu-400 border border-white/10 rounded-lg hover:border-jutu-400/30 transition-all"
          >
            ⬇ 导出数据备份
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
        <div className="max-w-6xl mx-auto">
          {renderPage()}
        </div>
      </main>
      </div>
      <FloatingAssistant pageKey={activePage} userProfile={userProfile} proposals={proposals} />
    </ErrorBoundary>
  );
}
