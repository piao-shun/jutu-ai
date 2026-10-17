import { useLocalStorage } from '../hooks/useLocalStorage.js';

export default function ThemeToggle() {
  const [dark, setDark] = useLocalStorage('jutu_dark2', false);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark2', next);
  };

  return (
    <button
      onClick={toggle}
      className="w-9 h-9 rounded-lg flex items-center justify-center text-gray-400 hover:text-jutu-400 hover:bg-white/5 transition-all"
      title={dark ? '切换浅色模式' : '切换深色模式'}
      aria-label={dark ? '切换浅色模式' : '切换深色模式'}
    >
      <span aria-hidden="true">{dark ? '☀️' : '🌙'}</span>
    </button>
  );
}