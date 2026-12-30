import { useEffect, useId, useRef, type ReactNode } from 'react';

interface Props {
  title: string; children: ReactNode; onClose: () => void; wide?: boolean; autoFocusSelector?: string;
}
export function Dialog({ title, children, onClose, wide, autoFocusSelector }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!node.open) node.showModal();
    const target = autoFocusSelector ? node.querySelector<HTMLElement>(autoFocusSelector) : null;
    target?.focus({ preventScroll: true });
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = previous; if (node.open) node.close(); };
  }, [autoFocusSelector]);
  return <dialog ref={ref} className={'modal' + (wide ? ' modal--wide' : '')} aria-labelledby={titleId}
    onCancel={e => { e.preventDefault(); onClose(); }}
    onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose(); } }}>
    <div className="modal__head"><h2 id={titleId}>{title}</h2><button className="icon-btn" type="button" aria-label="Закрыть" onClick={onClose}>×</button></div>
    {children}
  </dialog>;
}
