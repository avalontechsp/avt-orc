import { createPortal } from 'react-dom';

export function ModalPortal({ children }: { children: React.ReactNode }) {
  const el = document.getElementById('modal-root');
  if (!el) return null;

  return createPortal(children, el);
}