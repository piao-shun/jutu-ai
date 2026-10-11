export function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateCN(date) {
  if (!date) return '';
  const d = new Date(date);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export function getWeekNumber(date) {
  const d = new Date(date);
  const start = new Date(d.getFullYear(), 0, 1);
  const diff = (d - start) / 86400000;
  return Math.ceil((diff + start.getDay() + 1) / 7);
}

export function getDateRange(weekNum, year) {
  const y = year || new Date().getFullYear();
  const jan1 = new Date(y, 0, 1);
  const startDay = jan1.getDay();
  const dayOffset = (weekNum - 1) * 7 - startDay;
  const start = new Date(y, 0, 1 + dayOffset);
  const end = new Date(y, 0, 1 + dayOffset + 6);
  return { start: formatDate(start), end: formatDate(end) };
}

export function daysBetween(d1, d2) {
  const diff = Math.abs(new Date(d2) - new Date(d1));
  return Math.floor(diff / 86400000);
}

export function getCurrentDate() {
  return formatDate(new Date());
}

export function getRelativeTime(date) {
  if (!date) return '';
  const now = new Date();
  const d = new Date(date);
  const diff = (now - d) / 1000;
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}天前`;
  return formatDate(d);
}
