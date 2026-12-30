import type { RoomController } from '../net/useRoom';
import { otherSeat } from '../../shared/protocol';
import { Portrait, characterName } from './Portrait';
import { Trophy } from 'lucide-react';

export function Result({room, onLeave}: {room: RoomController; onLeave: () => void}) {
  const view = room.view!, result = view.result!, yours = view.self, theirs = otherSeat(yours);
  const win = result.winner === yours;
  const rematch = result.reason !== 'left' && !view.players[theirs]?.departed;
  const voted = !!view.players[yours]?.wantsRematch;
  return <main className="result-screen"><section className="result-card panel">
    <span className="result-icon" aria-hidden="true"><Trophy/></span>
    <h1>{result.reason === 'left' ? 'Партия завершена' : win ? 'Ты победил!' : 'Секрет раскрыт!'}</h1>
    <p>{result.reason === 'left' ? 'Второй игрок вышел из партии.' : win ? 'Ты первым угадал персонажа друга.' : 'Друг угадал твоего персонажа. Сыграете ещё раз?'}</p>
    <div className="reveal-pair">{[yours, theirs].map(seat => {
      const id = result.secrets[seat];
      return id ? <div key={seat}><span>{seat === yours ? 'Твой секрет' : 'Секрет друга'}</span><div className="reveal-picture"><Portrait id={id} eager/></div><strong>{characterName(id)}</strong></div> : null;
    })}</div>
    {room.error && <p className="notice error" role="alert">{room.error}</p>}
    {rematch ? <div className="result-actions"><button className="btn primary" data-testid="rematch" disabled={voted || room.busy || room.network !== 'online'} onClick={() => room.send({type:'rematch'})}>{voted ? 'Ждём согласия друга…' : view.players[theirs]?.wantsRematch ? 'Принять реванш' : 'Сыграть ещё раз'}</button>
      <button className="btn ghost" onClick={onLeave}>Выйти из комнаты</button></div> : <button className="btn primary" onClick={onLeave}>Вернуться на главную</button>}
  </section></main>;
}
