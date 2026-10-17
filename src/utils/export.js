const STORAGE_KEYS = [
  'jutu_favorite_topics',
  'jutu_proposals',
  'jutu_proposal_drafts',
  'jutu_favorite_literatures',
  'jutu_weekly_reports',
  'jutu_chat_history',
  'jutu_user_profile',
  'jutu_defense_records',
];

export function exportAllData() {
  const data = {};
  for (const key of STORAGE_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) data[key] = JSON.parse(raw);
    } catch {
      // skip invalid
    }
  }
  return {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function downloadJSON() {
  const payload = exportAllData();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jutu-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importData(jsonString) {
  const payload = JSON.parse(jsonString);
  if (!payload.data) throw new Error('无效的备份文件格式');
  let count = 0;
  for (const key of STORAGE_KEYS) {
    if (payload.data[key] !== undefined) {
      localStorage.setItem(key, JSON.stringify(payload.data[key]));
      count++;
    }
  }
  return count;
}

export function clearAllData() {
  for (const key of STORAGE_KEYS) {
    localStorage.removeItem(key);
  }
}