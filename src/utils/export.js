// 数据备份与恢复（P2 加固）：
// - STORAGE_KEYS 是白名单：导出/导入/清空都只碰这些键。
//   jutu_bp_plans 必须在列（修复：此前遗漏导致商业计划书换机丢失）。
//   jutu_favorite_literatures 已移除（文献改在线检索，收藏无意义）。
//   jutu_access_token 永不进白名单：令牌是本机凭证，不应跨设备传播。
export const STORAGE_KEYS = [
  'jutu_favorite_topics',
  'jutu_proposals',
  'jutu_proposal_drafts',
  'jutu_bp_plans',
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
    app: 'jutu',
    version: 2,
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

// 导入安全约束：
// - payload.app 必须是 'jutu'（挡住随手导错的其他应用备份）
// - version 仅接受 2 与 1（v1 = 旧格式 '1.0.0'，兼容导入并在 UI 提示）
// - payload.data 必须是对象
// - 白名单外的键不写入，仅在 skipped 里报告（数据来源未知，不能落盘）
export function importData(jsonString) {
  let payload;
  try {
    payload = JSON.parse(jsonString);
  } catch {
    throw new Error('备份文件不是合法 JSON');
  }
  const isV1 = payload.version === 1 || payload.version === '1.0.0';
  const isV2 = payload.version === 2;
  if (!isV1 && !isV2) throw new Error('不支持的备份文件版本');
  // v1 旧格式没有 app 字段，直接放行；v2 起必须带 app: 'jutu'
  if (isV2 && payload?.app !== 'jutu') throw new Error('这不是炬途的备份文件');
  if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
    throw new Error('备份文件已损坏');
  }

  const importedKeys = [];
  const skipped = [];
  for (const key of Object.keys(payload.data)) {
    if (!STORAGE_KEYS.includes(key)) {
      skipped.push(key);
      continue;
    }
    localStorage.setItem(key, JSON.stringify(payload.data[key]));
    importedKeys.push(key);
  }
  return { imported: importedKeys.length, skipped, isV1 };
}

export function clearAllData() {
  for (const key of STORAGE_KEYS) {
    localStorage.removeItem(key);
  }
}