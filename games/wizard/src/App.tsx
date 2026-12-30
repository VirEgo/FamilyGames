import { useEffect, useState } from 'react';
import { BookOpen, LogOut, Sparkles } from 'lucide-react';
import { Home } from './components/Home';
import { Lobby } from './components/Lobby';
import { GameBoard } from './components/GameBoard';
import { Result } from './components/Result';
import { Dialog } from './components/Dialog';
import { Rules } from './components/Rules';
import { useRoom } from './net/useRoom';
import { inviteUrl } from './net/session';
import './style.css';

declare global { interface Window { render_game_to_text?: () => string } }

export default function App() {
  const room = useRoom(), view=room.view;
  const [dialog,setDialog]=useState<'rules'|'leave'|null>(null);
  useEffect(()=>{
    window.render_game_to_text=()=>JSON.stringify(view ? {
      screen:view.phase, room:view.code, round:view.round, self:view.self,
      turn:view.turn, question:view.pending?.questionId ?? null,
      candidates:24-view.eliminated.length, history:view.history.length, winner:view.result?.winner ?? null,
    } : {screen:room.hasSession?'restoring':'home'});
    return ()=>{delete window.render_game_to_text;};
  },[view,room.hasSession]);
  useEffect(()=>{window.scrollTo({top:0,left:0,behavior:'instant'});},[view?.code,view?.round,view?.phase]);
  const leave=()=>{setDialog('leave'); room.setError('');};
  async function confirmLeave(){if(await room.leave())setDialog(null);}
  return <div className={'app-shell ' + (view ? 'in-room':'at-home')}>
    <header className="topbar"><div className="topbar-inner">
      <div className="wordmark"><span className="brand-icon" aria-hidden="true">✦</span><span>Угадай волшебника</span></div>
      <span className="header-rule" aria-hidden="true"/>
      <nav aria-label="Меню игры">{view&&view.phase!=='lobby'&&<span className="header-code">Комната <b>{view.code}</b></span>}<button aria-label="Как играть" className="top-link rules-link" type="button" onClick={()=>setDialog('rules')}><BookOpen aria-hidden="true"/><span>Как играть</span></button>
      {room.hasSession && <button className="top-link leave-link" type="button" data-testid="leave-room" onClick={leave}><LogOut aria-hidden="true"/><span>Выйти</span></button>}</nav>
    </div></header>
    <div className="page-wrap">
    {!view && !room.hasSession && import.meta.env.MODE === 'family' && <a className="family-hub-link" href="/">‹ Все игры</a>}
    {view && room.invite && room.invite !== view.code && <div className="connection-banner">В этой вкладке уже идёт игра. <a href={inviteUrl(room.invite)} target="_blank" rel="noopener noreferrer">Открыть приглашение в новой вкладке</a></div>}
    {view && room.network!=='online' && <div className="connection-banner" role="status">Восстанавливаем связь. Поле сохранено. <button onClick={room.reconnect}>Повторить</button></div>}
    {!view && room.hasSession ? <main className="restore panel"><Sparkles aria-hidden="true"/><h1>{room.restoring?'Возвращаемся в комнату…':'Не удалось восстановить связь'}</h1>
      <p>{room.error || 'Секрет и ход сохраняются, пока комната открыта.'}</p><div className="dialog-actions">
        <button className="btn primary" onClick={room.reconnect}>Повторить подключение</button><button className="btn secondary" onClick={leave}>Выйти из комнаты</button></div></main> :
      !view ? <Home room={room}/> : view.phase==='lobby' ? <Lobby key={view.code+view.round} room={room}/> : view.phase==='playing' ? <GameBoard key={view.code+view.round} room={room}/> : <Result room={room} onLeave={leave}/>}
    </div>
    {dialog==='rules' && <Rules onClose={()=>setDialog(null)}/>}
    {dialog==='leave' && <Dialog title="Выйти из комнаты?" onClose={()=>setDialog(null)}>
      <p>{view?.phase==='playing' ? 'Партия закончится, и победа достанется другу.' : 'Чтобы сыграть снова, можно будет создать новую комнату.'}</p>
      {room.network==='offline' && <p>Сейчас нет связи. Этот экран закроется, а сервер завершит партию после ожидания.</p>}
      {room.error && <p className="notice error" role="alert">{room.error}</p>}
      <div className="dialog-actions"><button type="button" className="btn primary" onClick={()=>setDialog(null)}>Остаться</button><button type="button" className="btn secondary" disabled={room.busy} data-testid="confirm-leave" onClick={confirmLeave}>Да, выйти</button></div>
    </Dialog>}
  </div>;
}
