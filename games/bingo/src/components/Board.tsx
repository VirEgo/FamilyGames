import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import { getItem } from '@shared/catalog';
import type { PublicPlayer } from '@shared/types';
import { boardArrowTarget } from '../lib/boardNavigation';
import { sounds } from '../lib/sound';
import { ItemArt } from './ItemArt';

export interface BoardProps {
  player: PublicPlayer;
  recentItemId?: string | null;
  winningLine?: number[] | null;
  label: string;
  interactive?: boolean;
  targetItemId?: string | null;
  missedItemId?: string | null;
  onMark?: (itemId: string) => void;
}

const WRONG_SHAKE_MS = 420;

export function Board({
  player,
  recentItemId = null,
  winningLine = null,
  label,
  interactive = false,
  targetItemId = null,
  missedItemId = null,
  onMark,
}: BoardProps) {
  const reduce = useReducedMotion();
  const markedSet = new Set(player.marked);
  const winningSet = new Set(winningLine ?? []);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const canMark = interactive && targetItemId !== null;
  // A player's own board remains navigable between turns so that marking a
  // card (or a search timeout) never discards keyboard focus.
  const keyboardEnabled = interactive || onMark !== undefined;
  const instructionsId = useId();
  const tileRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [focusIndex, setFocusIndex] = useState(0);
  const tabStop = Math.min(focusIndex, player.board.length - 1);

  useEffect(() => {
    setWrongId(null);
    if (wrongTimerRef.current !== null) {
      window.clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = null;
    }
  }, [targetItemId, interactive]);

  useEffect(() => {
    return () => {
      if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
    };
  }, []);

  const handleArrow = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!keyboardEnabled || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    const next = boardArrowTarget(index, event.key, player.board.length);
    if (next === null) return;
    event.preventDefault();
    tileRefs.current[next]?.focus();
  };

  const handleTap = (itemId: string) => {
    if (!canMark || markedSet.has(itemId)) return;

    if (itemId === targetItemId) {
      onMark?.(itemId);
      return;
    }

    sounds.wrong();
    setWrongId(itemId);
    if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current);
    wrongTimerRef.current = window.setTimeout(() => {
      wrongTimerRef.current = null;
      setWrongId(null);
    }, WRONG_SHAKE_MS);
  };

  return (
    <div
      className="board"
      role="group"
      aria-label={label}
      aria-describedby={keyboardEnabled ? instructionsId : undefined}
    >
      {keyboardEnabled && (
        <span id={instructionsId} className="sr-only">
          Стрелки перемещают между клетками. Enter или пробел отмечают карточку во время поиска.
        </span>
      )}
      {player.board.map((itemId, index) => {
        const item = getItem(itemId);
        const name = item?.name ?? 'Картинка';
        const tint = item?.tint ?? 'lilac';
        const isMarked = markedSet.has(itemId);
        const isWinning = winningSet.has(index);
        const isRecent = recentItemId === itemId;
        const isMissed = missedItemId === itemId && !isMarked;
        const isWrong = wrongId === itemId;
        const isTappable = canMark && !isMarked;

        const statusLabel = isMarked
          ? 'отмечено'
          : isMissed
            ? 'не успели отметить'
            : isTappable
              ? 'нажмите, чтобы отметить'
              : 'не отмечено';

        return (
          <motion.button
            key={itemId}
            type="button"
            ref={(button) => { tileRefs.current[index] = button; }}
            disabled={!keyboardEnabled}
            aria-disabled={!isTappable}
            tabIndex={keyboardEnabled && index === tabStop ? 0 : -1}
            onFocus={keyboardEnabled ? () => setFocusIndex(index) : undefined}
            onKeyDown={keyboardEnabled ? (event) => handleArrow(event, index) : undefined}
            onClick={() => handleTap(itemId)}
            className={[
              'tile',
              `tone--${tint}`,
              isTappable ? 'tile--tappable' : '',
              isMarked ? 'tile--marked' : '',
              isWinning ? 'tile--winning' : '',
              isRecent ? 'tile--recent' : '',
              isMissed ? 'tile--missed' : '',
              isWrong ? 'tile--wrong' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label={[
              name,
              statusLabel,
              isWinning ? 'в победном ряду' : '',
            ]
              .filter(Boolean)
              .join(', ')}
            initial={reduce ? false : { opacity: 0, y: 14, scale: 0.86 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={
              reduce
                ? { duration: 0 }
                : {
                    delay: 0.03 + Math.min(index * 0.02, 0.48),
                    type: 'spring',
                    stiffness: 270,
                    damping: 22,
                  }
            }
          >
            <ItemArt id={itemId} className="tile__art" />

            {isRecent && <span className="tile__now" aria-hidden="true" />}

            {isMarked && (
              <svg
                className="tile__mark"
                viewBox="0 0 100 100"
                aria-hidden="true"
                focusable="false"
              >
                <motion.path
                  d="M20 18 C36 34, 60 60, 81 83"
                  initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' }}
                />
                <motion.path
                  d="M81 19 C64 36, 39 61, 19 82"
                  initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={
                    reduce ? { duration: 0 } : { duration: 0.3, delay: 0.1, ease: 'easeOut' }
                  }
                />
              </svg>
            )}

            {isMarked && (
              <motion.span
                className="tile__seal"
                aria-hidden="true"
                initial={reduce ? false : { scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={
                  reduce ? { duration: 0 } : { delay: 0.22, type: 'spring', stiffness: 380, damping: 18 }
                }
              >
                <Check />
              </motion.span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
