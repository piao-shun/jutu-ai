export function truncate(text, maxLen) {
  if (!text) return '';
  return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
}

export function highlightKeyword(text, keyword) {
  if (!keyword || !text) return text;
  const reg = new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.split(reg);
}

export function generateId() {
  return Date.now() + Math.floor(Math.random() * 10000);
}

export function chunk(array, size) {
  const result = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}

export function debounce(fn, delay) {
  let timer = null;
  return function (...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

export function downloadAsText(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function getDifficultyColor(difficulty) {
  const map = {
    '入门级': 'text-green-600 bg-green-50 border-green-200',
    '进阶级': 'text-jutu-600 bg-jutu-50 border-jutu-200',
    '挑战级': 'text-red-600 bg-red-50 border-red-200',
  };
  return map[difficulty] || 'text-gray-600 bg-gray-50 border-gray-200';
}
