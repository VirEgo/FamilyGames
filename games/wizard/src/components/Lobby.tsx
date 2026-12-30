import { useState } from 'react';
import { otherSeat } from '../../shared/protocol';
import type { CharacterId } from '../../shared/catalog';
import type { RoomController } from '../net/useRoom';
import { RoomInvite } from './RoomInvite';
import { CharacterGrid } from './CharacterGrid';
import { CharacterDialog } from './CharacterDialog';
import { characterName } from './Portrait';
import { Check, Hourglass, UsersRound } from 'lucide-react';

export function Lobby({room}: {room: RoomController}) {
  const v=room.view!, me=v.players[v.self], other=v.players[otherSeat(v.self)];
  const [pick,setPick]=useState<CharacterId|null>(null);
  return <main className="lobby"><div className="lobby-intro"><div><h1>Комната волшебников</h1><p className="lead">{other ? 'Выберите по тайному персонажу. Когда оба будут готовы, начнётся игра.' : 'Пригласи друга и выбери тайного персонажа.'}</p></div>
    <RoomInvite code={v.code}/></div>
    <div className="player-status"><UsersRound aria-hidden="true"/>{[me,other].map((p,i) => {
        return <span key={i} className={p?.ready ? 'status-ready' : ''}>{p?.ready ? <Check/> : <Hourglass/>}
          {p ? (i ? p.name : 'Ты')+': '+(!p.online ? 'нет связи' : p.ready ? 'герой выбран' : 'выбирает') : 'Ждём друга'}</span>;
      })}</div>
    {room.error && !pick && <p className="notice error" role="alert">{room.error}</p>}
    <section aria-labelledby="pick-title"><div className="board-heading"><h2 id="pick-title">Выбери свой тайный портрет</h2><span>24 персонажа</span></div>
      {v.ownSecret && <p role="status" className="chosen-note">Твой секрет: <b>{characterName(v.ownSecret)}</b>. До начала игры его можно поменять.</p>}
      <CharacterGrid onPick={id=>{room.setError('');setPick(id);}} selected={v.ownSecret} label="Выбор тайного персонажа"/>
    </section>
    {pick && <CharacterDialog key={pick} room={room} id={pick} onClose={()=>setPick(null)} guessMode={false}/>}
  </main>;
}
