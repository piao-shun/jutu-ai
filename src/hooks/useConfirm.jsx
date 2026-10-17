import { useState, useCallback } from 'react';
import Modal from '../components/Modal.jsx';

export function useConfirm() {
  const [state, setState] = useState({ open: false, message: '', resolve: null });

  const confirm = useCallback((message) => {
    return new Promise((resolve) => {
      setState({ open: true, message, resolve });
    });
  }, []);

  const handleConfirm = useCallback(() => {
    state.resolve?.(true);
    setState({ open: false, message: '', resolve: null });
  }, [state]);

  const handleCancel = useCallback(() => {
    state.resolve?.(false);
    setState({ open: false, message: '', resolve: null });
  }, [state]);

  const confirmModal = (
    <Modal open={state.open} onClose={handleCancel} title="确认操作" maxWidth="max-w-md">
      <p className="text-sm text-dark-700 mb-4">{state.message}</p>
      <div className="flex gap-2 justify-end">
        <button onClick={handleCancel} className="px-4 py-2 text-sm text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-all">取消</button>
        <button onClick={handleConfirm} className="px-4 py-2 text-sm text-white bg-jutu-500 rounded-lg hover:bg-jutu-600 transition-all">确定</button>
      </div>
    </Modal>
  );

  return [confirm, confirmModal];
}