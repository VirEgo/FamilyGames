import { useEffect, useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, Heart, LoaderCircle, RotateCcw, Sparkles, Star } from 'lucide-react';
import { getItem } from '@shared/catalog';
import { winningLineItemIds } from '@shared/game';
import type { PublicPlayer, PublicRoom } from '@shared/types';
import { sounds } from '../lib/sound';
import { ConfettiBurst } from './ConfettiBurst';
import { ItemArt } from './ItemArt';
import { Modal } from './Modal';

type OutcomeTone = 'win' | 'draw' | 'lose';

interface LineGroup {
  key: string;
  label: string;
  tone: 'mine' | 'theirs';
  items: string[];
}

export interface ResultDialogProps {
  room: PublicRoom;
  me: PublicPlayer;
  opponent: PublicPlayer | null;
  connected: boolean;
  leaving: boolean;
  actionError: string | null;
  onRematch: () => void;
  onHome: () => void;
}

export function ResultDialog({ room, me, opponent, connected, leaving, actionError, onRematch, onHome }: ResultDialogProps) {
  const titleId = useId();
  const reduce = useReducedMotion();

  const isDraw = room.winner === 'draw';
  const iWon = room.winner === me.slot;
  const forfeit = room.finishReason === 'forfeit';
  const opponentGone = !opponent;
  const canRematch = !forfeit && opponent !== null;

  let tone: OutcomeTone = 'lose';
  let eyebrow = 'Раунд завершён';
  let title = 'Пять в ряд у соперника';
  let text = '';

  if (forfeit) {
    tone = iWon ? 'win' : 'lose';
    eyebrow = 'Соперник вышел';
    title = iWon ? 'Партия остаётся вам' : 'Раунд завершён';
    text = iWon
      ? 'Соперник покинул стол, и раунд завершился в вашу пользу. Возвращайтесь, когда захотите начать новый вечер.'
      : 'Соперник покинул комнату. Начните новый вечер с главной страницы.';
  } else if (isDraw) {
    tone = 'draw';
    eyebrow = 'Ничья';
    title = room.finishReason === 'deck-empty' ? 'Карточки закончились' : 'Ряд совпал у обоих';
    text = room.finishReason === 'deck-empty'
      ? 'Никто не собрал пять в ряд. Можно перемешать карточки и начать ещё один раунд.'
      : 'Два ряда в один вечер — редкое совпадение. Сыграйте ещё, чтобы узнать, кому достанется следующий.';
  } else if (iWon) {
    tone = 'win';
    eyebrow = 'Победа';
    title = 'Пять в ряд — красиво!';
    text = 'Ваш ряд собрался первым. Предложите сыграть ещё — соперник наверняка захочет отыграться.';
  } else {
    tone = 'lose';
    eyebrow = 'В этот раз не ваш ряд';
    title = 'Пять в ряд у соперника';
    text = `Ряд первым собрался у соперника — ${opponent?.name ?? 'гость'} забирает этот раунд. Карточки перемешаются, поля обновятся, и всё может сложиться иначе.`;
  }

  const groups: LineGroup[] = [];

  if (!forfeit && room.finishReason === 'line') {
    const winningLine = room.winningLines[me.slot];
    if ((isDraw || iWon) && winningLine) {
      groups.push({
        key: `me-${me.id}`,
        label: 'Ваш ряд',
        tone: 'mine',
        items: winningLineItemIds(me.board, winningLine),
      });
    }
    if (opponent) {
      const opponentLine = room.winningLines[opponent.slot];
      if ((isDraw || !iWon) && opponentLine) {
        groups.push({
          key: `them-${opponent.id}`,
          label: isDraw ? `Ряд ${opponent.name}` : 'Победный ряд',
          tone: 'theirs',
          items: winningLineItemIds(opponent.board, opponentLine),
        });
      }
    }
  }

  const celebrate = !forfeit && (isDraw || iWon);
  let rematchNote: string | null = null;

  if (canRematch) {
    if (!connected || !opponent?.connected) {
      rematchNote = 'Ждём восстановления связи, чтобы начать новую игру.';
    } else if (me.rematch) {
      rematchNote = 'Соперник ещё выбирает. Как только он согласится, начнётся новый раунд.';
    } else if (opponent?.rematch) {
      rematchNote = 'Соперник уже нажал «Сыграть ещё». Присоединяйтесь.';
    } else {
      rematchNote = 'Новые поля и новая колода — по согласию обоих.';
    }
  } else if (!forfeit && opponentGone) {
    rematchNote = 'Соперник вышел из комнаты — реванш сейчас недоступен.';
  }

  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        if (isDraw || iWon) {
          sounds.win();
        } else {
          sounds.lose();
        }
      },
      forfeit ? 200 : 450,
    );

    return () => window.clearTimeout(timer);
  }, [forfeit, iWon, isDraw]);

  let medal = <Heart size={30} />;
  if (isDraw) medal = <Star size={30} />;
  else if (iWon && !forfeit) medal = <Sparkles size={30} />;

  return (
    <Modal
      open
      dismissible={false}
      labelledBy={titleId}
      className={`result-modal result-modal--${tone}`}
      overlay={celebrate ? <ConfettiBurst /> : null}
    >
      <div className={`result result--${tone}`}>
        <p className="result__eyebrow">{eyebrow}</p>

        <div className={`result__medal result__medal--${tone}`} aria-hidden="true">
          {medal}
        </div>

        <h2 id={titleId} className="result__title">
          {title}
        </h2>
        <p className="result__text">{text}</p>

        {groups.length > 0 && (
          <div className="result__lines">
            {groups.map((group) => (
              <div
                key={group.key}
                className={`result__line-group result__line-group--${group.tone}`}
              >
                <span className="result__line-label">{group.label}</span>
                <div className="result__line">
                  {group.items.map((itemId, index) => {
                    const item = getItem(itemId);
                    const name = item?.name ?? 'Картинка';
                    return (
                      <motion.span
                        key={itemId}
                        className={`result__mini tone--${item?.tint ?? 'lilac'}`}
                        role="img"
                        aria-label={name}
                        title={name}
                        initial={reduce ? false : { opacity: 0, y: 10, scale: 0.7 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={
                          reduce
                            ? { duration: 0 }
                            : {
                                delay: 0.18 + index * 0.06,
                                type: 'spring',
                                stiffness: 300,
                                damping: 20,
                              }
                        }
                      >
                        <ItemArt id={itemId} />
                      </motion.span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="result__actions">
          {actionError && <p className="result__note" role="alert">{actionError}</p>}
          {!connected && !canRematch && <p className="result__note" role="status">Пока нет связи, можно вернуться на главную без подтверждения выхода.</p>}
          {canRematch && (
            <>
              <button
                type="button"
                className="btn btn--primary btn--wide"
                onClick={onRematch}
                disabled={!connected || !opponent?.connected || me.rematch || leaving}
              >
                {me.rematch ? (
                  <>
                    <LoaderCircle className="spin" size={18} aria-hidden="true" />
                    Ждём соперника…
                  </>
                ) : (
                  <>
                    <RotateCcw size={18} aria-hidden="true" />
                    Сыграть ещё
                  </>
                )}
              </button>
              {rematchNote && <p className="result__note">{rematchNote}</p>}
            </>
          )}

          {!canRematch && rematchNote && <p className="result__note">{rematchNote}</p>}

          <button
            type="button"
            className={canRematch ? 'btn btn--ghost btn--wide' : 'btn btn--primary btn--wide'}
            disabled={leaving}
            onClick={onHome}
          >
            <ArrowLeft size={18} aria-hidden="true" />
            На главную
          </button>
        </div>

        <p className="result__foot">
          Комната {room.code} · раунд {room.round}
        </p>
      </div>
    </Modal>
  );
}
