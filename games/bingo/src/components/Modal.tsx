import { useEffect, useRef } from 'react';
import type { MouseEvent as ReactMouseEvent, ReactNode, SyntheticEvent } from 'react';

export interface ModalProps {
  open: boolean;
  onClose?: () => void;
  dismissible?: boolean;
  labelledBy?: string;
  className?: string;
  overlay?: ReactNode;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  dismissible = true,
  labelledBy,
  className,
  overlay,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (dismissible) onClose?.();
  };

  const handleClick = (event: ReactMouseEvent<HTMLDialogElement>) => {
    if (!dismissible) return;
    if (event.target === event.currentTarget) onClose?.();
  };

  return (
    <dialog
      ref={dialogRef}
      className={['modal', className ?? ''].filter(Boolean).join(' ')}
      aria-labelledby={labelledBy}
      onCancel={handleCancel}
      onClick={handleClick}
    >
      {overlay}
      <div className="modal__panel">{children}</div>
    </dialog>
  );
}
