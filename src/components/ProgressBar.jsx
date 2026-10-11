export default function ProgressBar({ value, max = 100, color = 'jutu', showLabel = false, height = 'h-2' }) {
  const percent = Math.min(100, Math.max(0, (value / max) * 100));
  const colorMap = {
    jutu: 'from-jutu-400 to-jutu-600',
    green: 'from-green-400 to-green-600',
    blue: 'from-blue-400 to-blue-600',
    red: 'from-red-400 to-red-600',
  };

  return (
    <div className="w-full">
      <div className={`w-full ${height} bg-gray-100 rounded-full overflow-hidden`}>
        <div
          className={`h-full bg-gradient-to-r ${colorMap[color]} rounded-full transition-all duration-500`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {showLabel && (
        <div className="text-right text-xs text-gray-500 mt-1">{Math.round(percent)}%</div>
      )}
    </div>
  );
}
