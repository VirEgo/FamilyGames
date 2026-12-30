import {
  Check,
  Clock3,
  Copy,
  Heart,
  Hourglass,
  Layers,
  LockKeyhole,
  Plus,
  Share2,
  Sparkles,
  Star,
  WifiOff,
} from 'lucide-react';
import type { PublicPlayer, PublicRoom } from '@shared/types';
import { Board } from '../../components/Board';
import { PlayerAvatar } from '../../components/PlayerAvatar';
import { useRoomInviteUrl } from '../../lib/deployment';
import { canNativeShare } from '../../lib/share';

export interface LobbyProps {
  room: PublicRoom;
  me: PublicPlayer;
  opponent: PublicPlayer | null;
  connected: boolean;
  onReady: (value: boolean) => void;
  onCopyInvite: () => void;
  onShareInvite: () => void;
}

function SeatRow({ player, isMe }: { player: PublicPlayer; isMe: boolean }) {
  return (
    <li
      className={[
        'seat',
        !player.connected ? 'seat--offline' : '',
        player.ready ? 'seat--ready' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <PlayerAvatar name={player.name} size="md" />
      <div className="seat__info">
        <span className="seat__name">
          <span className="seat__name-text">{player.name}</span>
          {isMe && <em>это вы</em>}
        </span>
        <span className="seat__status">
          {!player.connected ? (
            <>
              <WifiOff size={14} aria-hidden="true" />
              Не на связи
            </>
          ) : player.ready ? (
            <>
              <Check size={14} aria-hidden="true" />
              Готово к старту
            </>
          ) : (
            <>
              <Clock3 size={14} aria-hidden="true" />
              За столом
            </>
          )}
        </span>
      </div>
      {player.ready && player.connected && (
        <span className="seat__badge" aria-hidden="true">
          <Check size={14} />
        </span>
      )}
    </li>
  );
}

function EmptySeat() {
  return (
    <li className="seat seat--empty">
      <span className="seat__placeholder" aria-hidden="true">
        <Plus size={20} />
      </span>
      <div className="seat__info">
        <span className="seat__name">Свободное место</span>
        <span className="seat__status">
          <Hourglass size={14} aria-hidden="true" />
          Ждём второго игрока
        </span>
      </div>
    </li>
  );
}

export function Lobby({
  room,
  me,
  opponent,
  connected,
  onReady,
  onCopyInvite,
  onShareInvite,
}: LobbyProps) {
  const twoAtTable = Boolean(opponent);
  const myReady = me.ready;
  const theirReady = opponent?.ready ?? false;
  const inviteUrl = useRoomInviteUrl(room.code);
  const shareAvailable = canNativeShare();

  let heading = 'Позовите второго игрока';
  let lead =
    'Отправьте ссылку тому, с кем хотите играть. Как только он войдёт, за столом станет на одного больше.';

  if (opponent) {
    if (myReady) {
      heading = 'Вы готовы. Ждём соперника';
      lead = 'Как только второй игрок тоже подтвердит готовность, начнём с короткого отсчёта.';
    } else if (theirReady) {
      heading = 'Соперник уже готов — ваш черёд';
      lead = 'Осталось нажать «Я готов». После этого сразу начнётся игра.';
    } else {
      heading = 'Оба за столом';
      lead = 'Осмотрите своё поле и нажмите «Я готов». Второй игрок должен сделать то же самое.';
    }
  }

  const hint = !connected
    ? 'Связь потерялась — пробуем восстановить.'
    : opponent && !opponent.connected
      ? 'Соперник не на связи. Дождитесь его возвращения.'
    : !twoAtTable
      ? 'Кнопка оживёт, когда второй игрок войдёт в комнату.'
      : myReady
        ? 'Отменить готовность можно в любой момент до старта.'
        : theirReady
          ? 'Соперник ждёт вашего подтверждения.'
          : 'Старт начнётся, когда оба подтвердите готовность.';

  return (
    <section className="lobby container" aria-labelledby="lobby-title">
      <div className="lobby__intro">
        <p className="eyebrow">Комната {room.code} · {room.theme === 'new-year' ? 'Новогодний набор' : 'лобби'}</p>
        <h1 id="lobby-title">{heading}</h1>
        <p className="lobby__lead">{lead}</p>
      </div>

      <div className="lobby__grid">
        <div className="lobby__col">
          <section className="lobby__seats clay-card" aria-label="Игроки за столом">
            <div className="lobby__card-head">
              <div>
                <p className="card-label">За столом</p>
                <h2>Кто сегодня играет</h2>
              </div>
              <span className="soft-badge">
                {twoAtTable ? '2 из 2' : '1 из 2'}
              </span>
            </div>

            <ul className="seats">
              <SeatRow player={me} isMe />
              {opponent ? <SeatRow player={opponent} isMe={false} /> : <EmptySeat />}
            </ul>

            <div className="lobby__cta">
              <button
                type="button"
                className={[
                  'btn',
                  'btn--wide',
                  myReady && twoAtTable && connected ? 'btn--soft' : 'btn--primary',
                ].join(' ')}
                disabled={!opponent || !connected || (!myReady && !opponent.connected)}
                onClick={() => onReady(!myReady)}
              >
                {!connected ? (
                  <>
                    <WifiOff size={18} aria-hidden="true" />
                    Подключаемся…
                  </>
                ) : !opponent || (!myReady && !opponent.connected) ? (
                  <>
                    <Hourglass size={18} aria-hidden="true" />
                    Ждём соперника
                  </>
                ) : myReady ? (
                  <>
                    <Check size={18} aria-hidden="true" />
                    Я готов — отменить
                  </>
                ) : (
                  <>
                    <Check size={18} aria-hidden="true" />
                    Я готов
                  </>
                )}
              </button>
              <p className="lobby__hint" aria-live="polite">
                {hint}
              </p>
            </div>
          </section>

          {!opponent ? (
            <section className="lobby__invite clay-card" aria-label="Приглашение в комнату">
              <div className="lobby__invite-head">
                <div>
                  <p className="card-label">Ссылка-приглашение</p>
                  <h2>Отправьте тому, с кем играете</h2>
                </div>
                <span className="code-badge" aria-label={`Код комнаты ${room.code}`}>
                  {room.code}
                </span>
              </div>

              <div className="invite-field">
                <span className="invite-field__url" title={inviteUrl}>
                  {inviteUrl}
                </span>
                <button
                  type="button"
                  className="icon-button icon-button--filled"
                  onClick={onCopyInvite}
                  aria-label="Скопировать ссылку"
                  title="Скопировать ссылку"
                >
                  <Copy size={18} />
                </button>
              </div>

              <div className="lobby__invite-actions">
                <button type="button" className="btn btn--primary lobby__copy" onClick={onCopyInvite}>
                  <Copy size={18} aria-hidden="true" />
                  Скопировать ссылку
                </button>
                {shareAvailable && (
                  <button type="button" className="btn btn--soft" onClick={onShareInvite}>
                    <Share2 size={18} aria-hidden="true" />
                    Поделиться
                  </button>
                )}
              </div>

              <p className="lobby__invite-note">
                <LockKeyhole size={14} aria-hidden="true" />
                Ссылка ведёт только в эту комнату. Второй игрок просто введёт имя.
              </p>
            </section>
          ) : (
            <section className="lobby__rules clay-card" aria-label="Памятка перед стартом">
              <p className="card-label">Пока ждём старт</p>
              <h2>Три вещи, которые стоит помнить</h2>
              <ul className="lobby__rules-list">
                <li>
                  <Star size={16} aria-hidden="true" />
                  <span>Пять картинок в ряд по горизонтали или вертикали.</span>
                </li>
                <li>
                  <Layers size={16} aria-hidden="true" />
                  <span>Выпавший предмет нужно найти и отметить на своём поле за десять секунд.</span>
                </li>
                <li>
                  <Heart size={16} aria-hidden="true" />
                  <span>Диагонали не считаются. Если ряд совпал у обоих — ничья.</span>
                </li>
              </ul>
            </section>
          )}
        </div>

        <section className="lobby__preview clay-card" aria-label="Ваше будущее поле">
          <div className="lobby__card-head">
            <div>
              <p className="card-label">Уже ваше</p>
              <h2>Поле 5 × 5</h2>
            </div>
            <span className="soft-badge">
              <Sparkles size={14} aria-hidden="true" />
              25 из 36 картинок
            </span>
          </div>

          <div className="lobby__board-wrap">
            <Board player={me} label="Ваше поле перед началом игры" />
          </div>

          <p className="lobby__preview-note">
            Картинки уже перемешаны. Когда предмет выпадет, его нужно найти на этом поле и
            отметить за десять секунд — не успели, и клетка останется пустой.
          </p>
        </section>
      </div>
    </section>
  );
}
