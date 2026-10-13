export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
      <div className="text-8xl mb-4">🔥</div>
      <h1 className="text-6xl font-bold text-jutu-500 mb-2">404</h1>
      <p className="text-lg text-gray-600 mb-1">页面走丢了</p>
      <p className="text-sm text-gray-400 mb-6">炬火指引的方向没有这条路</p>
      <button
        onClick={() => window.location.reload()}
        className="px-6 py-2.5 text-white bg-gradient-to-r from-jutu-500 to-jutu-600 rounded-lg hover:shadow-warm transition-all"
      >
        返回首页
      </button>
    </div>
  );
}