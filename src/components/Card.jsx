export default function Card({ children, className = '', hover = true, onClick, ...props }) {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl shadow-soft border border-jutu-100/50 p-5 ${
        hover ? 'transition-all duration-300 hover:shadow-warm hover:-translate-y-0.5' : ''
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
