import { useId } from 'react';
import { DoorOpen } from 'lucide-react';
import { Modal } from './Modal';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'warning';
  confirmDisabled?: boolean;
  message?: string | null;
  onGoHome?: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Остаться',
  tone = 'default',
  confirmDisabled,
  message,
  onGoHome,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();

  return (
    <Modal open={open} onClose={onCancel} labelledBy={titleId} className="confirm-modal">
      <div className="confirm">
        <span
          className={[
            'modal__icon',
            tone === 'warning' ? 'modal__icon--peach' : 'modal__icon--lilac',
          ].join(' ')}
          aria-hidden="true"
        >
          <DoorOpen size={22} />
        </span>
        <h2 id={titleId}>{title}</h2>
        <p className="confirm__text">{description}</p>
        {message && <p className="confirm__text" role="status">{message}</p>}
        <div className="confirm__actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={tone === 'warning' ? 'btn btn--danger' : 'btn btn--primary'}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
          {onGoHome && <button type="button" className="btn btn--ghost" onClick={onGoHome}>
            На главную без подтверждения выхода
          </button>}
        </div>
      </div>
    </Modal>
  );
}
