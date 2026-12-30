import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Layers, MessagesSquare, Trophy } from 'lucide-react';
import type { RoomController } from '../net/useRoom';
import { storedName } from '../net/session';
import hero from '../assets/library-hero.webp';
import smallHero from '../assets/library-hero-480.webp';

export function Home({room}: {room:RoomController}) {
  const [name, setName] = useState(storedName);
  const [code, setCode] = useState(room.invite);
  const joinRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (room.invite) { setCode(room.invite); joinRef.current?.focus({preventScroll:true}); } },[room.invite]);
  async function submit(e: FormEvent, join: boolean) { e.preventDefault(); await room.enter(join ? 'join' : 'create', name, code); }
  return <main className="home">
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-copy"><h1 id="home-title">Кто твой<br className="hero-break"/> волшебник?</h1>
        <div className="star-rule" aria-hidden="true"><i/>✦<i/></div>
        <p className="lead">Задавай вопросы и угадай персонажа друга!</p>
      </div>
      <div className="home-actions">
        <form onSubmit={e=>submit(e,false)}>
          <label htmlFor="nickname" className="sr-only">Твоё имя (по желанию)</label>
          <input id="nickname" autoComplete="nickname" maxLength={22} placeholder="Твоё имя (по желанию)" value={name} data-testid="player-name" onChange={e=>setName(e.target.value)}/>
          <button type="submit" className="btn primary create-btn" data-testid="create-room" disabled={room.busy}>Создать комнату</button>
        </form>
        <div className="separator"><span>или</span></div>
        <form className="join-form" onSubmit={e=>submit(e,true)}>
          <label htmlFor="room-code" className={room.invite?'invite-caption':'sr-only'}>{room.invite?'Тебя пригласили в комнату':'Код комнаты'}</label>
          <input id="room-code" className="code-input" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} inputMode="text" maxLength={6} required minLength={6} placeholder="Код комнаты" value={code} data-testid="room-code-input" onChange={e=>setCode(e.target.value.toUpperCase().replace(/\s/g,''))}/>
          <button type="submit" className="btn primary" ref={joinRef} data-testid="join-room" disabled={room.busy}>Присоединиться</button>
        </form>
        {room.busy && <p className="notice" role="status">Подключаемся…</p>}
        {room.error && <p className="notice error" role="alert">{room.error}</p>}
      </div>
      <div className="hero-scene"><picture><source media="(max-width: 600px)" srcSet={smallHero}/><img src={hero} alt="Карточки, книги и телескоп у окна волшебной библиотеки" width="1000" height="1000" fetchPriority="high"/></picture></div>
    </section>
    <section className="how-strip" aria-label="Три шага игры">
      <article><Layers aria-hidden="true"/><h2>Выбери персонажа</h2></article><article><MessagesSquare aria-hidden="true"/><h2>Задавай вопросы</h2></article>
      <article><Trophy aria-hidden="true"/><h2>Угадай первым</h2></article></section>
  </main>;
}