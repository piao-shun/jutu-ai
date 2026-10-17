import { useState, useCallback, useEffect } from 'react';

export function useToast() {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const toastEl = toast && (
    <div
      key={toast.id}
      className="fixed top-4 right-4 z-[60] animate-fade-in px-4 py-3 rounded-lg shadow-warm-lg text-sm flex items-center gap-2 max-w-sm"
      style={{
        background: toast.type === 'error' ? '#fef2f2' : toast.type === 'success' ? '#f0fdf4' : '#fffbeb',
        border: `1px solid ${toast.type === 'error' ? '#fecaca' : toast.type === 'success' ? '#bbf7d0' : '#fde68a'}`,
        color: toast.type === 'error' ? '#dc2626' : toast.type === 'success' ? '#16a34a' : '#d97706',
      }}
    >
      <span>{toast.type === 'error' ? '❌' : toast.type === 'success' ? '✅' : '💡'}</span>
      <span>{toast.message}</span>
    </div>
  );

  return [showToast, toastEl];
}