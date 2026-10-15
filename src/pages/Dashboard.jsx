import { useMemo } from 'react';
import Card from '../components/Card.jsx';
import FlameLogo from '../components/FlameLogo.jsx';
import { quotes } from '../data/quotes.js';
import { competitions } from '../data/competitions.js';

const KEY_DATES = [
  { name: '挑战杯', date: '2026-11-15', icon: '🏆', color: 'from-red-500 to-orange-600' },
  { name: '互联网+校赛', date: '2027-05-15', icon: '🚀', color: 'from-jutu-500 to-amber-600' },
  { name: '大创项目申报', date: '2027-04-15', icon: '💡', color: 'from-blue-500 to-cyan-600' },
];

export default function Dashboard({ onNavigate, stats }) {
  const quote = useMemo(() => {
    const idx = Math.floor(Math.random() * quotes.length);
    return quotes[idx];
  }, []);

  const countdowns = useMemo(() => {
    const now = new Date();
    return KEY_DATES.map((d) => {
      const target = new Date(d.date);
      const diff = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
      return { ...d, daysLeft: diff, isUrgent: diff <= 30 && diff > 0, isPast: diff <= 0 };
    }).filter((d) => !d.isPast).sort((a, b) => a.daysLeft - b.daysLeft);
  }, []);

  const quickEntries = [
    { key: 'topic', title: '选题推荐', desc: '发现适合你的科创方向', icon: '🎯', color: 'from-jutu-400 to-jutu-600' },
    { key: 'proposal', title: '申报书生成', desc: '分步骤撰写完整申报书', icon: '📝', color: 'from-amber-400 to-orange-600' },
    { key: 'literature', title: '文献检索', desc: '查文献、查重、找灵感', icon: '📚', color: 'from-orange-400 to-red-500' },
    { key: 'weekly', title: '周报管理', desc: '记录进展、追踪进度', icon: '📊', color: 'from-yellow-400 to-jutu-500' },
  ];

  const footprint = [
    { label: '收藏选题', value: stats.favoriteTopics, icon: '⭐', color: 'text-jutu-500' },
    { label: '申报书', value: stats.proposals, icon: '📄', color: 'text-amber-500' },
    { label: '文献收藏', value: stats.favoriteLiteratures, icon: '📚', color: 'text-orange-500' },
    { label: '周报', value: stats.weeklyReports, icon: '📈', color: 'text-red-500' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-jutu-500 via-jutu-600 to-amber-700 p-8 text-white shadow-warm-lg">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32" />
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-white/5 rounded-full translate-y-20 -translate-x-20" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <FlameLogo size={36} />
            <span className="text-lg font-semibold tracking-wide">炬途 · AI校园科创方案助手</span>
          </div>
          <p className="text-2xl md:text-3xl font-bold leading-relaxed mb-2">"{quote}"</p>
          <p className="text-jutu-100 text-sm mt-4">AI+行业方案｜智慧校园 · 让没有经验的同学也能迈出科创第一步</p>
        </div>
      </div>

      {countdowns.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {countdowns.map((c) => (
            <div key={c.name} className={`relative overflow-hidden rounded-xl p-5 text-white bg-gradient-to-br ${c.color} ${c.isUrgent ? 'ring-2 ring-red-300 animate-pulse' : ''}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90">{c.icon} {c.name}</p>
                  <p className="text-3xl font-bold mt-1">
                    {c.isUrgent ? '⚠️ ' : ''}{c.daysLeft} 天
                  </p>
                  <p className="text-xs opacity-80 mt-1">
                    {c.isUrgent ? '即将截止，抓紧准备！' : '距截止日期'}
                  </p>
                </div>
                <div className="text-5xl opacity-30">{c.icon}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div>
        <h2 className="text-lg font-bold text-dark-800 mb-3 flex items-center gap-2">
          <span className="w-1 h-5 bg-jutu-500 rounded-full" />
          快捷入口
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {quickEntries.map((entry) => (
            <Card key={entry.key} onClick={() => onNavigate(entry.key)} className="text-center group">
              <div className={`w-12 h-12 mx-auto rounded-xl bg-gradient-to-br ${entry.color} flex items-center justify-center text-2xl shadow-warm mb-3 group-hover:scale-110 transition-transform`}>
                {entry.icon}
              </div>
              <h3 className="font-bold text-dark-800 mb-1">{entry.title}</h3>
              <p className="text-xs text-gray-500">{entry.desc}</p>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-bold text-dark-800 mb-3 flex items-center gap-2">
          <span className="w-1 h-5 bg-jutu-500 rounded-full" />
          科创足迹
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {footprint.map((item) => (
            <Card key={item.label} hover={false} className="text-center">
              <div className={`text-3xl mb-2 ${item.color}`}>{item.icon}</div>
              <div className={`text-3xl font-bold ${item.color}`}>{item.value}</div>
              <div className="text-sm text-gray-500 mt-1">{item.label}</div>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-bold text-dark-800 mb-3 flex items-center gap-2">
          <span className="w-1 h-5 bg-jutu-500 rounded-full" />
          推荐竞赛
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {competitions.slice(0, 6).map((comp) => (
            <Card key={comp.id} className="group">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-bold text-dark-800 group-hover:text-jutu-600 transition-colors">{comp.shortName}</h3>
                <span className={`px-2 py-0.5 text-xs rounded-full border ${
                  comp.difficulty === '入门级' ? 'text-green-600 bg-green-50 border-green-200' :
                  comp.difficulty === '进阶级' ? 'text-jutu-600 bg-jutu-50 border-jutu-200' :
                  'text-red-600 bg-red-50 border-red-200'
                }`}>{comp.difficulty}</span>
              </div>
              <p className="text-sm text-gray-500 line-clamp-2 mb-3">{comp.intro}</p>
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <span className="px-2 py-0.5 bg-gray-50 rounded">{comp.level}</span>
                <span>📅 {comp.deadline}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-jutu-50 via-amber-50 to-jutu-50 p-8 text-center border border-jutu-100">
        <div className="absolute inset-0 bg-gradient-to-r from-jutu-200/20 via-amber-200/30 to-jutu-200/20 animate-glow" />
        <div className="relative z-10">
          <FlameLogo size={48} className="mx-auto mb-3 animate-flame" />
          <p className="text-2xl font-bold bg-gradient-to-r from-jutu-600 to-amber-600 bg-clip-text text-transparent">
            炬火引路，奔赴征途
          </p>
          <p className="text-sm text-gray-500 mt-2">一束微光亦可燎原 · 每一步都算数</p>
        </div>
      </div>
    </div>
  );
}
