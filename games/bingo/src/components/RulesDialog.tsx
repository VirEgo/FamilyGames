import { useId } from 'react';
import { Check, Heart, Sparkles, X } from 'lucide-react';
import { Modal } from './Modal';

const STEPS = [
  {
    title: 'Занимайте места',
    text: 'Создайте комнату и отправьте ссылку второму игроку. Когда оба окажетесь в лобби, нажмите «Я готов».',
  },
  {
    title: 'Ищите и отмечайте',
    text: 'Игроки ходят по очереди. В свой ход откройте карточку — у обоих будет десять секунд, чтобы найти этот предмет на своём поле и нажать на него. Не успели — клетка останется неотмеченной, а ход перейдёт сопернику.',
  },
  {
    title: 'Собирайте пять в ряд',
    text: 'Побеждает тот, у кого раньше совпадут пять картинок по горизонтали или по вертикали. Диагонали не считаются.',
  },
  {
    title: 'Если ряд совпал у обоих',
    text: 'Это ничья. После раунда можно сыграть ещё: поля и колода обновятся, если оба согласятся.',
  },
];

export interface RulesDialogProps {
  open: boolean;
  onClose: () => void;
}

export function RulesDialog({ open, onClose }: RulesDialogProps) {
  const titleId = useId();

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} className="rules-modal">
      <div className="modal__head">
        <span className="modal__icon modal__icon--lilac" aria-hidden="true">
          <Sparkles size={22} />
        </span>
        <div className="modal__heading">
          <p className="eyebrow">Коротко о главном</p>
          <h2 id={titleId}>Как играть вдвоём</h2>
        </div>
        <button type="button" className="icon-button modal__close" onClick={onClose} aria-label="Закрыть правила">
          <X size={20} />
        </button>
      </div>

      <ol className="rules">
        {STEPS.map((step, index) => (
          <li key={step.title} className="rules__item">
            <span className="rules__number" aria-hidden="true">
              {index + 1}
            </span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="rules__note">
        <Heart size={16} aria-hidden="true" />
        Карточки не повторяются: в колоде 36 предметов, а на каждом поле — 25 из них.
      </p>

      <button type="button" className="btn btn--primary btn--wide" onClick={onClose}>
        <Check size={18} aria-hidden="true" />
        Понятно
      </button>
    </Modal>
  );
}
