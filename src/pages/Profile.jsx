import { useState } from 'react';
import Card from '../components/Card.jsx';
import TagInput from '../components/TagInput.jsx';
import { majors, fields } from '../data/majors.js';

export default function Profile({ profile, setProfile, stats }) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState(profile);

  const save = () => {
    setProfile(local);
    setEditing(false);
  };

  const update = (key, value) => setLocal((prev) => ({ ...prev, [key]: value }));

  const addExperience = () => update('experiences', [...(local.experiences || []), { name: '', role: '', year: '' }]);
  const updateExperience = (idx, field, value) => {
    update('experiences', local.experiences.map((e, i) => (i === idx ? { ...e, [field]: value } : e)));
  };
  const removeExperience = (idx) => update('experiences', local.experiences.filter((_, i) => i !== idx));

  const dataStats = [
    { label: '收藏选题', value: stats.favoriteTopics, icon: '⭐', color: 'from-jutu-400 to-jutu-600' },
    { label: '申报书', value: stats.proposals, icon: '📄', color: 'from-amber-400 to-orange-600' },
    { label: '文献收藏', value: stats.favoriteLiteratures, icon: '📚', color: 'from-orange-400 to-red-500' },
    { label: '周报', value: stats.weeklyReports, icon: '📈', color: 'from-yellow-400 to-jutu-500' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-r from-jutu-50 to-amber-50 rounded-xl p-6 border border-jutu-100">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-dark-800 mb-1">👤 个人中心</h2>
            <p className="text-sm text-gray-500">管理你的基本信息、兴趣标签和科创经验</p>
          </div>
          {!editing && (
            <button onClick={() => { setLocal(profile); setEditing(true); }} className="px-3 py-1.5 text-sm bg-white text-jutu-600 rounded-lg border border-jutu-200 hover:bg-jutu-50 transition-all">✏ 编辑信息</button>
          )}
        </div>
      </div>

      <Card hover={false}>
        <h3 className="font-bold text-dark-800 mb-4">基本信息</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoField label="姓名" value={local.name} editing={editing} onChange={(v) => update('name', v)} placeholder="你的姓名" />
          <InfoField label="学校" value={local.school} editing={editing} onChange={(v) => update('school', v)} placeholder="你的学校" />
          <div>
            <label className="text-sm font-medium text-dark-700 mb-1 block">专业</label>
            {editing ? (
              <select value={local.major || ''} onChange={(e) => update('major', e.target.value)} className="input">
                <option value="">请选择专业</option>
                {majors.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            ) : (
              <p className="text-sm text-dark-700 py-2">{local.major || '未填写'}</p>
            )}
          </div>
          <InfoField label="年级" value={local.grade} editing={editing} onChange={(v) => update('grade', v)} placeholder="如：大二" />
          <InfoField label="学号" value={local.studentId} editing={editing} onChange={(v) => update('studentId', v)} placeholder="你的学号" />
        </div>

        <div className="mt-4">
          <label className="text-sm font-medium text-dark-700 mb-1 block">科创兴趣标签</label>
          {editing ? (
            <TagInput tags={local.interests || []} onChange={(tags) => update('interests', tags)} suggestions={fields} placeholder="添加兴趣领域" />
          ) : (
            <div className="flex flex-wrap gap-2 py-2">
              {(local.interests || []).length > 0 ? local.interests.map((tag) => (
                <span key={tag} className="px-2.5 py-1 text-sm bg-jutu-50 text-jutu-700 rounded border border-jutu-100">{tag}</span>
              )) : <span className="text-sm text-gray-400">未设置</span>}
            </div>
          )}
        </div>

        {editing && (
          <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
            <button onClick={save} className="px-4 py-2 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all">保存</button>
            <button onClick={() => setEditing(false)} className="px-4 py-2 text-sm text-gray-600 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-all">取消</button>
          </div>
        )}
      </Card>

      <Card hover={false}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-dark-800">过往经验记录</h3>
          {editing && <button onClick={addExperience} className="text-sm text-jutu-600 hover:text-jutu-700">+ 添加经验</button>}
        </div>
        {(local.experiences || []).length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">还没有记录过经验</p>
        ) : (
          <div className="space-y-3">
            {(local.experiences || []).map((exp, i) => (
              <div key={i} className="p-3 bg-gray-50 rounded-lg">
                {editing ? (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                    <input value={exp.name} onChange={(e) => updateExperience(i, 'name', e.target.value)} className="input" placeholder="竞赛/项目名称" />
                    <input value={exp.role} onChange={(e) => updateExperience(i, 'role', e.target.value)} className="input" placeholder="角色/分工" />
                    <input value={exp.year} onChange={(e) => updateExperience(i, 'year', e.target.value)} className="input" placeholder="年份" />
                    <button onClick={() => removeExperience(i)} className="px-3 text-sm text-red-500 hover:text-red-600">删除</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="text-lg">🏆</span>
                    <div>
                      <p className="font-medium text-dark-700">{exp.name}</p>
                      <p className="text-xs text-gray-500">{exp.role} · {exp.year}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <div>
        <h3 className="font-bold text-dark-800 mb-3">我的数据汇总</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {dataStats.map((s) => (
            <Card key={s.label} hover={false} className="text-center">
              <div className={`w-12 h-12 mx-auto rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-2xl mb-2`}>{s.icon}</div>
              <div className="text-2xl font-bold text-dark-800">{s.value}</div>
              <div className="text-sm text-gray-500 mt-1">{s.label}</div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function InfoField({ label, value, editing, onChange, placeholder }) {
  return (
    <div>
      <label className="text-sm font-medium text-dark-700 mb-1 block">{label}</label>
      {editing ? (
        <input value={value || ''} onChange={(e) => onChange(e.target.value)} className="input" placeholder={placeholder} />
      ) : (
        <p className="text-sm text-dark-700 py-2">{value || '未填写'}</p>
      )}
    </div>
  );
}
