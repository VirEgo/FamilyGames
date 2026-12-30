import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { GameTheme } from '@shared/types';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  CircleAlert,
  CircleHelp,
  Heart,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  Plus,
  Snowflake,
  Sparkles,
  Leaf,
} from 'lucide-react';
import { Brand } from '../components/Brand';
import { ItemArt } from '../components/ItemArt';
import { RulesDialog } from '../components/RulesDialog';
import { SoundToggle } from '../components/SoundToggle';
import { isFamilyBuild, isPagesBuild, onlineUnavailable } from '../lib/deployment';
import heroLarge from '../assets/evening-table.webp';
import heroSmall from '../assets/evening-table-480.webp';
import winterLarge from '../assets/winter-evening.webp';
import winterSmall from '../assets/winter-evening-480.webp';
import { waitForGameConnection } from '../lib/connectWait';
import { createGameSocket } from '../lib/socket';
import {
  ROOM_CODE_LENGTH,
  loadGameTheme,
  loadName,
  normalizeCode,
  saveGameTheme,
  saveName,
  saveRoomSession,
} from '../lib/storage';

const HOW_STEPS = [
  {
    title: 'Позовите своего',
    art: 'key',
    winterArt: 'ny-postcard',
    text: 'Создайте комнату и отправьте ссылку. Второй игрок просто введёт имя — без регистрации и лишних кнопок.',
  },
  {
    title: 'Открывайте карточки',
    art: 'mushroom',
    winterArt: 'ny-bauble',
    text: 'По очереди открывайте карточки из общей колоды. Выпавший предмет оба игрока ищут на своём поле и отмечают за десять секунд.',
  },
  {
    title: 'Соберите пять в ряд',
    art: 'star',
    winterArt: 'ny-star',
    text: 'Горизонталь или вертикаль — и победа ваша. Диагонали не считаем. Если ряд совпал у обоих, это ничья.',
  },
];

type EntryMode = 'create' | 'join';

export function HomePage() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  const [mode, setMode] = useState<EntryMode>('create');
  const [name, setName] = useState(loadName);
  const [theme, setTheme] = useState<GameTheme>(loadGameTheme);
  const winter = theme === 'new-year';
  const illustration = winter ? winterLarge : heroLarge;
  const smallIllustration = winter ? winterSmall : heroSmall;
  const chooseTheme = (next: GameTheme) => {
    setTheme(next);
    saveGameTheme(next);
  };
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [socket] = useState(createGameSocket);
  const active = useRef(false);
  const createAbort = useRef<AbortController | null>(null);
  const submitting = useRef(false);
  useEffect(() => {
    active.current = true;
    if (!onlineUnavailable) socket.connect();
    return () => {
      active.current = false;
      createAbort.current?.abort();
      socket.disconnect();
    };
  }, [socket]);
  const [error, setError] = useState<string | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);

  const switchMode = (next: EntryMode) => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current || onlineUnavailable) return;

    const cleanName = name.trim().slice(0, 18) || 'Гость';

    if (mode === 'join') {
      const normalized = normalizeCode(code);
      if (normalized.length !== ROOM_CODE_LENGTH) {
        setError('Код комнаты состоит из пяти символов. Проверьте, нет ли опечатки.');
        return;
      }
      setError(null);
      saveName(cleanName);
      navigate(`/room/${normalized}`);
      return;
    }

    const controller = new AbortController();
    createAbort.current = controller;
    submitting.current = true;
    setPending(true);
    setError(null);
    saveName(cleanName);

    try {
      await waitForGameConnection(socket, controller.signal);
      if (!active.current || controller.signal.aborted) return;
      const response = await socket.timeout(9000).emitWithAck('room:create', { name: cleanName, theme });
      if (!active.current) return;
      if (!response.ok) {
        setError(response.error);
        return;
      }
      saveRoomSession(response.room.code, { token: response.token, playerId: response.playerId });
      navigate(`/room/${response.room.code}`);
    } catch {
      if (active.current) setError('Не получилось связаться с сервером. Проверьте соединение и попробуйте ещё раз.');
    } finally {
      createAbort.current = null;
      submitting.current = false;
      if (active.current) setPending(false);
    }
  };

  return (
    <div className="home" data-game-theme={theme}>
      <header className="site-header container">
        <Brand />
        <div className="site-header__actions">
          {isFamilyBuild && <a className="btn btn--ghost btn--small family-hub-link" href="/">‹ Все игры</a>}
          <SoundToggle />
          <button
            type="button"
            className="btn btn--ghost btn--small site-header__help"
            onClick={() => setRulesOpen(true)}
            aria-label="Как играть"
          >
            <CircleHelp size={18} aria-hidden="true" />
            <span className="site-header__help-text">Как играть</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero container" aria-labelledby="hero-title">
          <div className="hero__copy">
            {winter && <p className="winter-kicker"><Snowflake size={14} aria-hidden="true" /> Новогодняя коллекция</p>}
            <h1 id="hero-title" className="hero__title">Тихое бинго</h1>
            <p className="hero__lead">
              {winter
                ? 'За окном снег. На столе — 36 новогодних картинок.'
                : 'Пять картинок в ряд, тёплый свет и немного осенней магии.'}
            </p>
            <p className="hero__intro">
              Позовите близкого человека — и устройте тихий вечер, который запомнится.
            </p>
          </div>

          <picture className="hero-art">
            <img
              src={illustration}
              srcSet={`${smallIllustration} 480w, ${illustration} 1200w`}
              sizes="(max-width: 679px) calc(100vw - 32px), (max-width: 1199px) 46vw, 630px"
              alt={winter ? 'Чашка чая, подарки и игрушечный снеговик у заснеженного окна' : 'Тёплый свет лампы, чай и тыква у осеннего окна'}
              width={1200}
              height={800}
              fetchPriority="high"
            />
          </picture>

          <motion.div
            className="hero__form"
            initial={reduce ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            <form className="entry-card" onSubmit={handleSubmit} noValidate>
              <div className="entry-card__head">
                <span className="entry-card__icon" aria-hidden="true">
                  <Sparkles size={20} />
                </span>
                <div>
                  <p className="entry-card__title">Начнём вечер</p>
                  <p className="entry-card__subtitle">
                    {mode === 'create'
                      ? 'Пригласите второго игрока по ссылке.'
                      : 'Введите код из пяти символов.'}
                  </p>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="home-name">
                  Как вас называть?
                </label>
                <input
                  id="home-name"
                  className="text-input"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={18}
                  autoComplete="nickname"
                  placeholder="Например, Саша"
                />
              </div>

              {mode === 'create' && (
                <fieldset className="deck-choice" disabled={pending}>
                  <legend className="field-label">Набор картинок</legend>
                  <div className="deck-choice__options">
                    <label className="deck-choice__option">
                      <input type="radio" name="game-theme" value="new-year" checked={winter} onChange={() => chooseTheme('new-year')} />
                      <span><Snowflake size={16} aria-hidden="true" /> Новогодний</span>
                    </label>
                    <label className="deck-choice__option">
                      <input type="radio" name="game-theme" value="classic" checked={!winter} onChange={() => chooseTheme('classic')} />
                      <span><Leaf size={16} aria-hidden="true" /> Классический</span>
                    </label>
                  </div>
                </fieldset>
              )}

              <AnimatePresence initial={false}>
                {mode === 'join' && (
                  <motion.div
                    className="entry-code"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
                    transition={reduce ? { duration: 0.1 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="field-group entry-code__inner">
                      <label className="field-label" htmlFor="home-code">
                        Код комнаты
                      </label>
                      <input
                        id="home-code"
                        className="text-input text-input--code"
                        type="text"
                        value={code}
                        onChange={(event) => {
                          setCode(normalizeCode(event.target.value));
                          setError(null);
                        }}
                        maxLength={ROOM_CODE_LENGTH}
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        placeholder="ABC12"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {onlineUnavailable && (
                <p className="entry-status" role="status">Онлайн-комнаты пока недоступны: игровой сервер не подключён.</p>
              )}

              {error && (
                <p className="form-error" role="alert">
                  <CircleAlert size={16} aria-hidden="true" />
                  <span>{error}</span>
                </p>
              )}

              <button type="submit" className="btn btn--primary btn--wide entry-submit" disabled={pending || onlineUnavailable}>
                {pending ? (
                  <LoaderCircle className="spin" size={18} aria-hidden="true" />
                ) : mode === 'create' ? (
                  <ArrowRight size={18} aria-hidden="true" />
                ) : (
                  <LogIn size={18} aria-hidden="true" />
                )}
                {pending ? 'Создаём комнату…' : mode === 'create' ? 'Создать комнату' : 'Войти в комнату'}
              </button>

              {pending && isPagesBuild ? (
                <p className="entry-switch" role="status">
                  Запускаем игровой сервер. В первый раз это может занять около минуты.
                </p>
              ) : (
                <p className="entry-switch">
                  {mode === 'create' ? (
                    <>
                      Уже есть код комнаты?{' '}
                      <button type="button" className="link-button" disabled={pending} onClick={() => switchMode('join')}>
                        Войти по коду
                      </button>
                    </>
                  ) : (
                    <>
                      Хотите позвать своего человека?{' '}
                      <button
                        type="button"
                        className="link-button"
                        disabled={pending}
                        onClick={() => switchMode('create')}
                      >
                        <Plus size={14} aria-hidden="true" />
                        Создать комнату
                      </button>
                    </>
                  )}
                </p>
              )}
            </form>

            <p className="entry-note">
              <LockKeyhole size={14} aria-hidden="true" />
              Без регистрации — только имя и ссылка для второго игрока.
            </p>
          </motion.div>
        </section>

        <section className="how container" aria-labelledby="how-title">
          <div className="how__head">
            <div>
              <p className="eyebrow">Три шага до ряда</p>
              <h2 id="how-title">Как проходит тихий вечер</h2>
            </div>
            <p className="how__lead">
              Между ходами можно не спешить. За столом только вы, соперник и 36 картинок, которые ждут своей
              очереди.
            </p>
          </div>

          <ol className="how__grid">
            {HOW_STEPS.map((step, index) => (
              <li key={step.title} className="how-card">
                <span className="how-card__art" aria-hidden="true"><ItemArt id={winter ? step.winterArt : step.art} /></span>
                <div>
                  <span className="how-card__number" aria-hidden="true">0{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="site-footer container">
        <Brand compact />
        <p className="site-footer__text">
          <Heart size={14} aria-hidden="true" />
          Сделано для тихих вечеров
        </p>
      </footer>

      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}
