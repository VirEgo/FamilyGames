import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Grid2x2,
  Hourglass,
  LoaderCircle,
  Search,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { getItem } from '@shared/catalog';
import type { PublicPlayer, PublicRoom } from '@shared/types';
import { Board } from '../../components/Board';
import { ItemArt } from '../../components/ItemArt';
import { Modal } from '../../components/Modal';
import { PlayerAvatar } from '../../components/PlayerAvatar';
import { RevealCard } from '../../components/RevealCard';
import { sounds } from '../../lib/sound';

export interface GameProps {
  room: PublicRoom;
  me: PublicPlayer;
  opponent: PublicPlayer | null;
  connected: boolean;
  drawing: boolean;
  searchDeadline: number | null;
  onDraw: () => void;
  onMark: (itemId: string) => void;
}

interface TurnPlayerProps {
  player: PublicPlayer;
  isMe: boolean;
  active: boolean;
  statusOverride?: string | null;
  onOpen?: (trigger: HTMLButtonElement) => void;
}

function TurnPlayer({ player, isMe, active, statusOverride, onOpen }: TurnPlayerProps) {
  const online = player.connected;
  const isActive = active && online;
  const status = !online
    ? 'не в сети'
    : statusOverride ??
      (isMe
        ? active
          ? 'ваш ход'
          : 'ждёт'
        : active
          ? 'ходит'
          : 'ждёт');

  const className = [
    'turn-player',
    isActive ? 'is-active' : '',
    onOpen ? 'turn-player--button' : '',
    !online ? 'is-offline' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {onOpen ? (
        <span className="turn-player__peek" aria-hidden="true">
          <Grid2x2 size={13} />
          <span>поле</span>
        </span>
      ) : <PlayerAvatar name={player.name} size="sm" />}
      <span className="turn-player__info">
        <span className="turn-player__name">{player.name}</span>
        <span className="turn-player__status">
          <span className="turn-player__dot" aria-hidden="true" />
          <span className="turn-player__status-text">{status}</span>
        </span>
      </span>
    </>
  );

  if (onOpen) {
    return (
      <button
        type="button"
        className={className}
        onClick={(event) => onOpen(event.currentTarget)}
        aria-haspopup="dialog"
        aria-label={`Открыть поле соперника: ${player.name}`}
        title="Подсмотреть поле соперника"
      >
        {content}
      </button>
    );
  }

  return <div className={className}>{content}</div>;
}

export function Game({ room, me, opponent, connected, drawing, searchDeadline, onDraw, onMark }: GameProps) {
  const reduce = useReducedMotion();
  const peekTitleId = useId();
  const [peekOpen, setPeekOpen] = useState(false);
  const peekTrigger = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!peekOpen && peekTrigger.current) {
      // The conditionally rendered dialog has now left the top layer.
      peekTrigger.current.focus({ preventScroll: true });
      peekTrigger.current = null;
    }
  }, [peekOpen]);

  const isPlaying = room.phase === 'playing';
  const searchActive = isPlaying && room.searchEndsAt !== null;
  const isMyTurn = isPlaying && room.turn === me.slot;
  const activeSlot = isPlaying ? room.turn : null;
  const lastMove = room.lastMove;
  const lastMoveAt = lastMove?.at ?? null;
  const currentItemId = lastMove?.itemId ?? null;
  const hitMe = lastMove?.hit[me.slot] ?? false;
  const hitOpponent = lastMove?.hit[me.slot === 0 ? 1 : 0] ?? false;
  const myMarkedCurrent = currentItemId !== null && me.marked.includes(currentItemId);
  const opponentMarkedCurrent =
    currentItemId !== null && opponent !== null && opponent.marked.includes(currentItemId);
  const targetItemId = searchActive ? currentItemId : null;
  const missedItemId =
    isPlaying && !searchActive && currentItemId !== null && hitMe && !myMarkedCurrent
      ? currentItemId
      : null;

  const prevMoveAtRef = useRef<number | null>(lastMoveAt);
  const prevMarkedRef = useRef(myMarkedCurrent);
  const wasSearchingRef = useRef(searchActive);
  const lastSearchRef = useRef({
    itemId: currentItemId,
    hitMe,
    markedByMe: myMarkedCurrent,
  });

  const history = room.drawn.slice(-6);
  const peekVisible = peekOpen && room.phase === 'playing' && opponent !== null;

  useEffect(() => {
    if (lastMoveAt === null || lastMoveAt === prevMoveAtRef.current) return;
    prevMoveAtRef.current = lastMoveAt;
    sounds.flip();
  }, [lastMoveAt]);

  useEffect(() => {
    const wasMarked = prevMarkedRef.current;
    prevMarkedRef.current = myMarkedCurrent;
    if (myMarkedCurrent && !wasMarked) sounds.stamp();
  }, [myMarkedCurrent]);

  useEffect(() => {
    const wasSearching = wasSearchingRef.current;
    const previous = lastSearchRef.current;
    const missed =
      wasSearching &&
      !searchActive &&
      previous.itemId !== null &&
      previous.hitMe &&
      !previous.markedByMe &&
      !(previous.itemId === currentItemId && myMarkedCurrent);

    wasSearchingRef.current = searchActive;
    lastSearchRef.current = {
      itemId: currentItemId,
      hitMe,
      markedByMe: myMarkedCurrent,
    };

    if (missed) sounds.miss();
  }, [searchActive, currentItemId, hitMe, myMarkedCurrent]);

  const myStatus = searchActive
    ? hitMe
      ? myMarkedCurrent
        ? 'отметил'
        : 'ищет'
      : 'нет карты'
    : null;
  const opponentStatus = searchActive
    ? hitOpponent
      ? opponentMarkedCurrent
        ? 'отметил'
        : 'ищет'
      : 'нет карты'
    : null;

  const currentItemName = currentItemId ? getItem(currentItemId)?.name ?? 'карточку' : 'карточку';

  const canDraw = isMyTurn && connected && !drawing && Boolean(opponent?.connected) && !searchActive;

  const drawLabel = !connected
    ? 'Подключаемся…'
    : searchActive
      ? 'Идёт поиск…'
      : !opponent?.connected
        ? 'Ждём соперника…'
        : drawing
          ? 'Открываем карточку…'
          : isMyTurn ? 'Открыть карточку' : 'Ход соперника';

  const drawHint = !connected
    ? 'Связь прервалась — восстанавливаем соединение.'
    : searchActive
      ? hitMe
        ? myMarkedCurrent
          ? 'Отметка поставлена. Ждём соперника или конца времени.'
          : `Найдите «${currentItemName}» на своём поле и нажмите на неё, пока идёт время.`
        : 'Этой карточки на вашем поле нет — ждём, пока соперник ищет её у себя.'
      : !opponent?.connected
        ? 'Соперник не на связи. Когда он вернётся, можно будет открыть следующую карточку.'
        : isMyTurn
          ? 'Откройте карточку — у обоих будет десять секунд, чтобы найти её на своём поле.'
          : 'Сейчас очередь соперника. Его поле можно подсмотреть.';

  return (
    <section className="game container" aria-label="Игровой стол">
      <h1 className="sr-only">
        Игра «Тихое бинго», раунд {room.round}
      </h1>

      <div className="game__layout">
        <aside className="game__side" aria-label="Ход игры">
          <div className="turn-strip" role="group" aria-label="Очередь хода и колода">
            <TurnPlayer
              player={me}
              isMe
              active={activeSlot === me.slot}
              statusOverride={myStatus}
            />

            <div
              className="turn-strip__deck"
              title={`В колоде осталось карточек: ${room.deckCount}`}
            >
              <span className="turn-strip__deck-count">{room.deckCount}</span>
              <span className="turn-strip__deck-label">в колоде</span>
            </div>

            {opponent ? (
              <TurnPlayer
                player={opponent}
                isMe={false}
                active={activeSlot === opponent.slot}
                statusOverride={opponentStatus}
                onOpen={(trigger) => {
                  peekTrigger.current = trigger;
                  setPeekOpen(true);
                }}
              />
            ) : (
              <div className="turn-player turn-player--empty">Соперник вышел</div>
            )}
          </div>

          <div className="game__draw clay-card">
            <RevealCard
              move={room.lastMove}
              mySlot={me.slot}
              searchEndsAt={room.searchEndsAt}
              searchDeadline={searchDeadline}
              markedByMe={myMarkedCurrent}
              markedByOpponent={opponentMarkedCurrent}
            >
              {room.phase === 'finished' ? (
                <div className="game__finished">
                  <Sparkles size={18} aria-hidden="true" />
                  Раунд завершён
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn--primary btn--wide game__draw-button"
                  onClick={onDraw}
                  disabled={!canDraw}
                >
                  {!connected ? (
                    <WifiOff size={19} aria-hidden="true" />
                  ) : searchActive ? (
                    <Search size={19} aria-hidden="true" />
                  ) : drawing ? (
                    <LoaderCircle className="spin" size={19} aria-hidden="true" />
                  ) : isMyTurn ? (
                    <Sparkles size={19} aria-hidden="true" />
                  ) : (
                    <Hourglass size={19} aria-hidden="true" />
                  )}
                  <span className="game__draw-label">{drawLabel}</span>
                </button>
              )}
            </RevealCard>
          </div>
        </aside>

        <div className="game__board-panel">
          <div className="game__board-head">
            <div>
              <p className="card-label">Соберите пять в ряд</p>
              <h2 className="game__board-title">Ваше поле</h2>
            </div>
            <span className="soft-badge">
              <Sparkles size={14} aria-hidden="true" />
              <span className="game__marked-label">Отмечено</span>{' '}{me.marked.length} из 25
            </span>
          </div>

          <div
            className={`game__board-wrap${searchActive ? ' game__board-wrap--searching' : ''}`}
          >
            <Board
              player={me}
              winningLine={room.finishReason === 'line' ? room.winningLines[me.slot] : null}
              label="Ваше поле"
              interactive={searchActive && connected && hitMe && !myMarkedCurrent}
              targetItemId={targetItemId}
              missedItemId={missedItemId}
              onMark={onMark}
            />
          </div>
        </div>

        <div className="game__notes">
          {room.phase !== 'finished' && <p className="game__draw-hint" aria-live="polite">{drawHint}</p>}
          <div className="game__history" aria-label="Последние выпавшие карточки">
            <span className="game__history-label">Выпали</span>
            <div className="game__history-list">
              <AnimatePresence initial={false} mode="popLayout">
                {history.map((itemId) => {
                  const item = getItem(itemId);
                  const name = item?.name ?? 'Картинка';
                  return (
                    <motion.span
                      key={itemId}
                      layout
                      className={`history-token tone--${item?.tint ?? 'lilac'}`}
                      role="img"
                      aria-label={name}
                      title={name}
                      initial={reduce ? false : { opacity: 0, scale: 0.5, y: -8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.5 }}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 320, damping: 24 }
                      }
                    >
                      <ItemArt id={itemId} />
                    </motion.span>
                  );
                })}
              </AnimatePresence>
              {history.length === 0 && <span className="game__history-empty">пока ничего</span>}
            </div>
          </div>
        </div>
      </div>

      {peekVisible && opponent && (
        <Modal
          open
          onClose={() => setPeekOpen(false)}
          labelledBy={peekTitleId}
          className="peek-modal"
        >
          <div className="modal__head">
            <div className="peek-modal__who">
              <PlayerAvatar name={opponent.name} size="md" />
              <div className="modal__heading">
                <p className="eyebrow">Поле соперника</p>
                <h2 id={peekTitleId}>{opponent.name}</h2>
              </div>
            </div>
            <button
              type="button"
              className="icon-button modal__close"
              onClick={() => setPeekOpen(false)}
              aria-label="Закрыть поле соперника"
            >
              <X size={20} />
            </button>
          </div>

          <div className="peek-modal__board">
            <Board
              player={opponent}
              recentItemId={room.lastMove?.itemId ?? null}
              label={`Поле соперника: ${opponent.name}`}
            />
          </div>

          <p className="peek-modal__note">
            Отмечено {opponent.marked.length} из 25. Подсматривать не запрещено — так интереснее.
          </p>
        </Modal>
      )}
    </section>
  );
}
