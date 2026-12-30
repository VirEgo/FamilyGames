import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  CircleAlert,
  LockKeyhole,
  LogIn,
  LoaderCircle,
  Star,
} from 'lucide-react';
import { Brand } from '../../components/Brand';
import { ItemArt } from '../../components/ItemArt';
import { PlayerAvatar } from '../../components/PlayerAvatar';
import { SoundToggle } from '../../components/SoundToggle';
import type { GateInfo } from '../../hooks/useRoomSession';
import { loadName, saveName } from '../../lib/storage';

export interface InviteGateProps {
  gate: GateInfo;
  joining: boolean;
  connected: boolean;
  joinError: string | null;
  onJoin: (name: string) => void;
  onHome: () => void;
}

interface ClosedCopy {
  art: string;
  eyebrow: string;
  title: string;
  text: string;
}

function closedCopy(gate: GateInfo): ClosedCopy {
  if (gate.phase === 'playing') {
    return {
      art: gate.theme === 'new-year' ? 'ny-clock' : 'ghost',
      eyebrow: 'Игра уже идёт',
      title: 'Эта партия началась без вас',
      text: 'Когда раунд закончится, попросите у хозяина новую ссылку — или создайте свою комнату. Это займёт полминуты.',
    };
  }

  if (gate.phase === 'finished') {
    return {
      art: gate.theme === 'new-year' ? 'ny-candle' : 'candle',
      eyebrow: 'Раунд завершён',
      title: 'Здесь уже доиграли',
      text: 'Попросите прислать новую ссылку после реванша или начните свою комнату — стол накроется так же уютно.',
    };
  }

  return {
    art: gate.theme === 'new-year' ? 'ny-snow-globe' : 'web',
    eyebrow: 'Мест больше нет',
    title: 'За столом уже двое',
    text: 'Похоже, ссылка предназначалась кому-то другому. Создайте свою комнату и позовите своего человека.',
  };
}

export function InviteGate({ gate, joining, connected, joinError, onJoin, onHome }: InviteGateProps) {
  const [name, setName] = useState(loadName);
  const [localError, setLocalError] = useState<string | null>(null);
  const error = localError ?? joinError;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (joining || !connected) return;
    const cleanName = name.trim().slice(0, 18);
    setLocalError(null);
    saveName(cleanName || 'Гость');
    onJoin(cleanName);
  };

  const closed = closedCopy(gate);

  return (
    <div className="gate" data-game-theme={gate.theme}>
      <header className="site-header container">
        <Brand />
        <div className="site-header__actions">
          <SoundToggle />
        </div>
      </header>

      <main className="gate__main container">
        {gate.canJoin ? (
          <section className="gate__card clay-card" aria-labelledby="gate-title">
            <div className="gate__host">
              <PlayerAvatar name={gate.hostName} size="lg" />
              <div className="gate__host-text">
                <p className="eyebrow">Вас приглашает</p>
                <h1 id="gate-title">{gate.hostName}</h1>
                <p className="gate__meta">Комната {gate.code} · {gate.theme === 'new-year' ? 'новогодний набор' : 'ждёт второго игрока'}</p>
              </div>
              <span className="gate__invite-stamp" aria-hidden="true">
                <Star size={22} fill="currentColor" />
              </span>
            </div>

            <p className="gate__text">
              Осталось представиться — и можно занимать место за столом. Когда оба подтвердите
              готовность, начнём с короткого отсчёта.
            </p>

            <form className="gate__form" onSubmit={handleSubmit} noValidate>
              <div className="field-group">
                <label className="field-label" htmlFor="gate-name">
                  Как вас называть?
                </label>
                <input
                  id="gate-name"
                  className="text-input"
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setLocalError(null);
                  }}
                  maxLength={18}
                  autoComplete="nickname"
                  placeholder="Ваше имя"
                />
              </div>

              {error && (
                <p className="form-error" role="alert">
                  <CircleAlert size={16} aria-hidden="true" />
                  <span>{error}</span>
                </p>
              )}

              <button type="submit" className="btn btn--primary btn--wide" disabled={joining || !connected}>
                {joining ? (
                  <LoaderCircle className="spin" size={18} aria-hidden="true" />
                ) : (
                  <LogIn size={18} aria-hidden="true" />
                )}
                {!connected ? 'Подключаемся…' : joining ? 'Входим в комнату…' : 'Сесть за стол'}
              </button>
            </form>

            <div className="gate__perks">
              <span>
                <Star size={14} aria-hidden="true" />
                Поле 5 × 5
              </span>
              <span>
                <LockKeyhole size={14} aria-hidden="true" />
                Только для двоих
              </span>
            </div>

            <button type="button" className="text-button gate__home" onClick={onHome}>
              <ArrowLeft size={16} aria-hidden="true" />
              На главную
            </button>
          </section>
        ) : (
          <section className="gate__card gate__card--closed clay-card" aria-labelledby="gate-title">
            <div className="gate__closed-art" aria-hidden="true">
              <ItemArt id={closed.art} />
            </div>

            <p className="eyebrow">{closed.eyebrow}</p>
            <h1 id="gate-title">{closed.title}</h1>
            <p className="gate__text">{closed.text}</p>

            <div className="gate__closed-host">
              <PlayerAvatar name={gate.hostName} size="sm" />
              <span>
                Комната {gate.code} · {gate.hostName}
              </span>
            </div>

            {error && (
              <p className="form-error" role="alert">
                <CircleAlert size={16} aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <button type="button" className="btn btn--primary btn--wide" onClick={onHome}>
              <ArrowLeft size={18} aria-hidden="true" />
              На главную
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
