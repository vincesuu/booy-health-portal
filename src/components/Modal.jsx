import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

// Native modal dialogs supply focus trapping, Escape, and focus restoration.
// All scheduling forms share the existing glass-panel treatment.
export default function Modal({ title, onClose, busy = false, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={titleId} className="portal-modal glass-panel"
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <div className="flex items-center justify-between gap-3 mb-5">
        <h2 id={titleId} className="text-lg font-bold">{title}</h2>
        <button type="button" onClick={onClose} disabled={busy} aria-label="Close modal"
          className="portal-secondary min-w-[44px] px-2"><X className="w-4 h-4" /></button>
      </div>
      {children}
    </dialog>
  );
}
