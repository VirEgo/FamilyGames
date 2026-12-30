import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CircleAlert,
  CircleHelp,
  Copy,
  DoorOpen,
  LoaderCircle,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import type { PublicPlayer, PublicRoom, RoomPhase } from '@shared/types';
import { Brand } from '../components/Brand';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ResultDialog } from '../components/ResultDialog';
import { RulesDialog } from '../components/RulesDialog';
import { SoundToggle } from '../components/SoundToggle';
import { StartCurtain } from '../components/StartCurtain';
import { useRoomSession, type RoomSession } from '../hooks/useRoomSession';
import { isPagesBuild, useRoomInviteUrl } from '../lib/deployment';
import { copyText, shareInvite } from '../lib/share';
import { sounds } from '../lib/sound';
import { normalizeCode } from '../lib/storage';
import { NotFoundPage } from './NotFoundPage';
import { Game } from './room/Game';
import { InviteGate } from './room/InviteGate';
import { Lobby } from './room/Lobby';

type ToastKind = 'info' | 'error';

interface ToastMessage {
  id: number;
  text: string;
  kind: ToastKind;
}

function LoadingScreen({ code }: { code: string }) {
  return (
    <div className="status-screen">
      <header className="site-header container">
        <Brand />
      </header>
      <main className="status-screen__main container" aria-busy="true">
        <div className="status-card clay-card">
          <span className="status-card__icon" aria-hidden="true">
            <LoaderCircle className="spin" size={28} />
          </span>
          <p className="eyebrow">{code ? `Комната ${code}` : 'Тихое бинго'}</p>
          <h1>Заглядываем внутрь…</h1>
          <p className="status-card__text">
            {isPagesBuild ? 'Подключаемся к игровому серверу. Первый запуск может занять около минуты.'
              : 'Секунду — проверяем, свободно ли место за столом.'}
          </p>
        </div>
      </main>
    </div>
  );
}

function ConnectionError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="status-screen">
      <header className="site-header container">
        <Brand />
      </header>
      <main className="status-screen__main container">
        <div className="status-card clay-card">
          <span className="status-card__icon status-card__icon--peach" aria-hidden="true">
            <WifiOff size={26} />
          </span>
          <p className="eyebrow">Связь потерялась</p>
          <h1>Не получилось войти в комнату</h1>
          <p className="status-card__text">
            Проверьте интернет и попробуйте ещё раз. Если не выйдет, вернитесь на главную и
            создайте новую комнату.
          </p>
          <div className="status-card__actions">
            <button type="button" className="btn btn--primary" onClick={onRetry}>
              <RefreshCw size={18} aria-hidden="true" />
              Попробовать снова
            </button>
            <Link to="/" className="btn btn--ghost">
              <ArrowLeft size={18} aria-hidden="true" />
              На главную
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const session = useRoomSession(code);
  const normalized = normalizeCode(code ?? '');

  if (session.status === 'loading') {
    return <LoadingScreen code={normalized} />;
  }

  if (session.status === 'not-found') {
    return (
      <NotFoundPage
        eyebrow="Комната не нашлась"
        title="Кажется, этой комнаты больше нет"
        description="Ссылка могла устареть, а игра — уже завершиться. Создайте новую комнату или попросите свежую ссылку."
      />
    );
  }

  if (session.status === 'expired' || session.status === 'replaced') {
    const replaced = session.status === 'replaced';
    return <NotFoundPage eyebrow="Игра в этой вкладке завершена"
      title={replaced ? 'Комната открыта в другой вкладке' : 'Время комнаты истекло'}
      description={replaced ? 'Продолжайте партию там. Эта вкладка больше не управляет вашим местом за столом.'
        : 'Эта комната закрылась. На главной можно начать новую игру.'} />;
  }

  if (session.status === 'error') {
    return <ConnectionError onRetry={session.retry} />;
  }

  if (session.status === 'gate' && session.gate) {
    return (
      <InviteGate
        gate={session.gate}
        joining={session.joining}
        connected={session.connected}
        joinError={session.joinError}
        onJoin={session.join}
        onHome={() => navigate('/')}
      />
    );
  }

  if (!session.room || !session.me) {
    return <LoadingScreen code={normalized} />;
  }

  return (
    <JoinedRoom
      session={session}
      room={session.room}
      me={session.me}
      opponent={session.opponent}
    />
  );
}

interface JoinedRoomProps {
  session: RoomSession;
  room: PublicRoom;
  me: PublicPlayer;
  opponent: PublicPlayer | null;
}

function JoinedRoom({ session, room, me, opponent }: JoinedRoomProps) {
  const navigate = useNavigate();
  const { connected, drawing, actionError, clearActionError } = session;
  const { ready: setReady, draw, mark, rematch, leave } = session;

  const [rulesOpen, setRulesOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [curtain, setCurtain] = useState<{ key: number } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const prevPhaseRef = useRef<RoomPhase | null>(null);
  const curtainKeyRef = useRef(0);
  const toastIdRef = useRef(0);

  const notify = useCallback((text: string, kind: ToastKind = 'info') => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, text, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!actionError || leaveOpen || room.phase === 'finished') return;
    notify(actionError, 'error');
    clearActionError();
  }, [actionError, clearActionError, notify, leaveOpen, room.phase]);

  useEffect(() => {
    const previous = prevPhaseRef.current;
    prevPhaseRef.current = room.phase;

    if (previous === 'lobby' && room.phase === 'playing') {
      // On phones the ready button is well below the top of the new game.
      window.scrollTo({ top: 0, behavior: 'instant' });
      curtainKeyRef.current += 1;
      setCurtain({ key: curtainKeyRef.current });
    }

    if (room.phase !== 'playing') setCurtain(null);

    setRulesOpen(false);
    setLeaveOpen(false);
  }, [room.phase]);

  const inviteUrl = useRoomInviteUrl(room.code);

  const handleCopyInvite = useCallback(async () => {
    const ok = await copyText(inviteUrl);
    if (ok) {
      notify('Ссылка на комнату скопирована.');
    } else {
      notify('Не получилось скопировать ссылку. Скопируйте её из адресной строки.', 'error');
    }
  }, [inviteUrl, notify]);

  const handleShareInvite = useCallback(async () => {
    const outcome = await shareInvite(
      inviteUrl,
      `Сыграем в «Тихое бинго»? Комната ${room.code}.`,
    );

    if (outcome === 'copied') {
      notify('Ссылка скопирована — отправьте её сопернику.');
    } else if (outcome === 'shared') {
      notify('Приглашение отправлено.');
    } else if (outcome === 'failed') {
      notify('Не получилось поделиться ссылкой. Скопируйте её из адресной строки.', 'error');
    }
  }, [inviteUrl, notify, room.code]);

  const handleReady = useCallback(
    (value: boolean) => {
      if (value) {
        sounds.ready();
      } else {
        sounds.tap();
      }
      setReady(value);
    },
    [setReady],
  );

  const handleCurtainDone = useCallback(() => {
    setCurtain(null);
  }, []);

  const handleLeave = async () => {
    if (await leave()) navigate('/', { replace: true });
  };

  const leaveCopy =
    room.phase === 'playing'
      ? {
          title: 'Выйти из игры?',
          description:
            'Раунд ещё идёт. Если выйти сейчас, победа достанется сопернику, а комната закроется для вас.',
          confirmLabel: 'Выйти и уступить',
        }
      : room.phase === 'finished'
        ? {
            title: 'Выйти из комнаты?',
            description:
              'Вы вернётесь на главную. Если соперник ещё в комнате, она останется для него открытой.',
            confirmLabel: 'На главную',
          }
        : opponent
          ? {
              title: 'Выйти из комнаты?',
              description:
                'Соперник останется в лобби. Пока комната открыта и место свободно, можно снова войти по той же ссылке.',
              confirmLabel: 'Выйти',
            }
          : {
              title: 'Выйти из комнаты?',
              description: 'Комната закроется. Вернуться в неё можно будет только по новой ссылке.',
              confirmLabel: 'Выйти',
            };

  return (
    <div className="room" data-game-theme={room.theme ?? 'classic'} data-room-phase={room.phase}>
      <header className="room-header container">
        <Brand />

        <div className="room-header__actions">
          <button
            type="button"
            className="code-chip"
            onClick={() => void handleCopyInvite()}
            aria-label={`Скопировать ссылку на комнату ${room.code}`}
            title="Скопировать ссылку на комнату"
          >
            <span className="code-chip__label">Комната</span>
            <span className="code-chip__code">{room.code}</span>
            <Copy size={14} aria-hidden="true" />
          </button>

          <SoundToggle />

          <button
            type="button"
            className="icon-button"
            onClick={() => setRulesOpen(true)}
            aria-label="Как играть"
            title="Как играть"
          >
            <CircleHelp size={20} />
          </button>

          <button
            type="button"
            className="btn btn--ghost btn--small room-header__leave"
            onClick={() => setLeaveOpen(true)}
            aria-label="Выйти из комнаты"
            title="Выйти из комнаты"
          >
            <DoorOpen size={18} aria-hidden="true" />
            <span className="room-header__leave-text">Выйти</span>
          </button>
        </div>
      </header>

      <main className="room-main">
        {room.phase === 'lobby' ? (
          <Lobby
            room={room}
            me={me}
            opponent={opponent}
            connected={connected}
            onReady={handleReady}
            onCopyInvite={() => void handleCopyInvite()}
            onShareInvite={() => void handleShareInvite()}
          />
        ) : (
          <Game
            room={room}
            me={me}
            opponent={opponent}
            connected={connected}
            drawing={drawing}
            searchDeadline={session.clock?.deadline ?? null}
            onDraw={draw}
            onMark={mark}
          />
        )}
      </main>

      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <ConfirmDialog
        open={leaveOpen}
        title={leaveCopy.title}
        description={leaveCopy.description}
        confirmLabel={leaveCopy.confirmLabel}
        cancelLabel="Остаться"
        tone={room.phase === 'playing' ? 'warning' : 'default'}
        confirmDisabled={!connected || session.leaving}
        onGoHome={!connected ? () => navigate('/') : undefined}
        message={!connected ? 'Ждём соединения, чтобы подтвердить выход.' : actionError}
        onConfirm={handleLeave}
        onCancel={() => setLeaveOpen(false)}
      />

      <AnimatePresence>
        {curtain && room.phase === 'playing' && (
          <StartCurtain key={curtain.key} onDone={handleCurtainDone} />
        )}
      </AnimatePresence>

      {room.phase === 'finished' && (
        <ResultDialog
          room={room}
          me={me}
          opponent={opponent}
          connected={connected}
          leaving={session.leaving}
          actionError={actionError}
          onRematch={rematch}
          onHome={!connected ? () => navigate('/') : handleLeave}
        />
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className={`toast toast--${toast.kind}`}
            role={toast.kind === 'error' ? 'alert' : 'status'}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            {toast.kind === 'error' ? (
              <CircleAlert size={18} aria-hidden="true" />
            ) : (
              <Check size={18} aria-hidden="true" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
