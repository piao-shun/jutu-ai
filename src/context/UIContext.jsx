import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import Modal from '../components/Modal.jsx';

const UIContext = createContext(null);

export function UIProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false, message: '', resolve: null });

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  const confirm = useCallback((message) => {
    return new Promise((resolve) => {
      setConfirmState({ open: true, message, resolve });
    });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleConfirm = useCallback(() => {
    confirmState.resolve?.(true);
    setConfirmState({ open: false, message: '', resolve: null });
  }, [confirmState]);

  const handleCancel = useCallback(() => {
    confirmState.resolve?.(false);
    setConfirmState({ open: false, message: '', resolve: null });
  }, [confirmState]);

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
      <span aria-hidden="true">{toast.type === 'error' ? '❌' : toast.type === 'success' ? '✅' : '💡'}</span>
      <span>{toast.message}</span>
    </div>
  );

  const confirmModal = (
    <Modal open={confirmState.open} onClose={handleCancel} title="确认操作" maxWidth="max-w-md">
      <p className="text-sm text-dark-700 mb-4">{confirmState.message}</p>
      <div className="flex gap-2 justify-end">
        <button onClick={handleCancel} className="px-4 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-all">取消</button>
        <button onClick={handleConfirm} className="px-4 py-2 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all">确定</button>
      </div>
    </Modal>
  );

  return (
    <UIContext.Provider value={{ showToast, confirm }}>
      {children}
      {toastEl}
      {confirmModal}
    </UIContext.Provider>
  );
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used within UIProvider');
  return ctx;
}