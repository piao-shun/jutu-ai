export default function FlameLogo({ size = 32, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="flameGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="50%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="flameInner" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="100%" stopColor="#FDBA74" />
        </linearGradient>
      </defs>
      <path
        fill="url(#flameGrad)"
        d="M16 2C16 2 9 11 9 19a7 7 0 0 0 14 0C23 11 16 2 16 2z"
        className="animate-flame"
        style={{ transformOrigin: '16px 24px' }}
      />
      <path
        fill="url(#flameInner)"
        d="M16 11C16 11 12.5 16 12.5 20.5a3.5 3.5 0 0 0 7 0C19.5 16 16 11 16 11z"
      />
    </svg>
  );
}
