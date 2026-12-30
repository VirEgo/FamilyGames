import { useEffect, useState, type ReactNode } from 'react';
import { Sparkles, Timer } from 'lucide-react';
import { getItem } from '@shared/catalog';
import type { LastMove, PlayerSlot } from '@shared/types';
import { ItemArt } from './ItemArt';

export interface RevealCardProps {
  children: ReactNode;
  move: LastMove | null;
  mySlot: PlayerSlot;
  searchEndsAt?: number | null;
  searchDeadline: number | null;
  markedByMe?: boolean;
  markedByOpponent?: boolean;
}

type ChipTone = 'hit' | 'search' | 'missed' | 'miss';

function chipState(
  hit: boolean,
  marked: boolean,
  searching: boolean,
  isMe: boolean,
): { tone: ChipTone; label: string } {
  if (!hit) return { tone: 'miss', label: 'нет' };
  if (marked) return { tone: 'hit', label: 'отмечено' };
  if (searching) return { tone: 'search', label: isMe ? 'ищите' : 'ищет' };
  return { tone: 'missed', label: isMe ? 'не успели' : 'не успел' };
}

function otherSlot(slot: PlayerSlot): PlayerSlot {
  return slot === 0 ? 1 : 0;
}

function SearchTimer({ duration, deadline }: { duration: number; deadline: number }) {
  const [now, setNow] = useState(() => performance.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(performance.now()), 80);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = Math.max(0, deadline - now);
  const ratio = Math.min(1, Math.max(0, remaining / duration));
  const seconds = (remaining / 1000).toFixed(1);
  const urgent = remaining > 0 && remaining <= Math.min(1600, duration * 0.35);

  return (
    <div className={`search-timer${urgent ? ' search-timer--urgent' : ''}`} role="timer" aria-label="Время на поиск" aria-live="off">
      <div className="search-timer__head">
        <span className="search-timer__label">
          <Timer size={14} />
          На поиск
        </span>
        <span className="search-timer__seconds">{seconds} с</span>
      </div>
      <div className="search-timer__track">
        <span className="search-timer__bar" style={{ transform: `scaleX(${ratio})` }} />
      </div>
    </div>
  );
}

export function RevealCard({
  children,
  move,
  mySlot,
  searchEndsAt = null,
  searchDeadline,
  markedByMe = false,
  markedByOpponent = false,
}: RevealCardProps) {
  const item = move ? getItem(move.itemId) : undefined;
  const cardKey = move && item ? `${move.at}-${move.itemId}` : 'idle';
  const mine = move?.hit[mySlot] ?? false;
  const theirs = move?.hit[otherSlot(mySlot)] ?? false;
  const searching = move !== null && searchEndsAt !== null;
  const myChip = chipState(mine, markedByMe, searching, true);
  const theirChip = chipState(theirs, markedByOpponent, searching, false);

  const outcome = !mine
    ? 'На вашем поле её нет.'
    : markedByMe
      ? 'Вы отметили её на своём поле.'
      : searching
        ? 'Она есть на вашем поле — успейте её отметить.'
        : 'Вы не успели её отметить.';

  const announcement =
    move && item
      ? `Выпала карточка «${item.name}». ${outcome}`
      : 'Здесь появится карточка, когда кто-нибудь откроет первый предмет.';

  const hasTimer = searching && move !== null && searchEndsAt !== null && searchDeadline !== null;

  return (
    <section className="reveal" aria-label="Выпавшая карточка">
      <p className="sr-only" role="status">
        {announcement}
      </p>

      <div className="reveal__stage" aria-hidden="true">
        {move && item ? (
          <div
            key={cardKey}
            className={`reveal__card reveal__card--front tone--${item.tint}`}
          >
            <span className="reveal__eyebrow">
              <Sparkles size={13} />
              Выпала карта
            </span>
            <span className="reveal__art">
              <ItemArt id={item.id} />
            </span>
            <strong className="reveal__name">{item.name}</strong>
            <span className="reveal__shine" />
          </div>
        ) : (
          <div
            key="idle"
            className="reveal__card reveal__card--back"
          >
            <svg className="reveal__back-moon" viewBox="0 0 64 64" focusable="false">
              <path d="M41 10a23 23 0 1 0 13 37 19 19 0 0 1-13-37Z" fill="#F6D98F" />
            </svg>
            <span className="reveal__back-star reveal__back-star--one" />
            <span className="reveal__back-star reveal__back-star--two" />
            <span className="reveal__back-star reveal__back-star--three" />
            <span className="reveal__back-text">Закрытая колода</span>
          </div>
        )}
      </div>

      <div className="reveal__action">
        {hasTimer && (
          <SearchTimer key={move.at} duration={Math.max(1, searchEndsAt - move.at)} deadline={searchDeadline} />
        )}
        <div hidden={hasTimer}>{children}</div>
      </div>

      <div className="reveal__chips" aria-hidden="true">
        {move && item ? (
          <>
            <span className={`result-chip result-chip--${myChip.tone}`}>
              <span className="result-chip__dot" />
              Ваше поле: {myChip.label}
            </span>
            <span className={`result-chip result-chip--${theirChip.tone}`}>
              <span className="result-chip__dot" />
              Соперник: {theirChip.label}
            </span>
          </>
        ) : (
          <span className="result-chip result-chip--idle">36 картинок · 25 на поле</span>
        )}
      </div>
    </section>
  );
}
