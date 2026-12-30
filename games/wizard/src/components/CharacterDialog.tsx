import { useState } from 'react';
import { getCharacter, type CharacterId } from '../../shared/catalog';
import { Dialog } from './Dialog';
import { Portrait } from './Portrait';
import type { RoomController } from '../net/useRoom';
import { otherSeat } from '../../shared/protocol';

export function CharacterDialog({room, id, onClose, guessMode}: {room: RoomController; id: CharacterId; onClose: () => void; guessMode: boolean}) {
  const view = room.view!;
  const [confirm, setConfirm] = useState(guessMode);
  const c = getCharacter(id);
  const lobby = view.phase === 'lobby';
  const canGuess = !lobby && !view.pending && view.turn === view.self && view.players[otherSeat(view.self)]?.online === true;
  const crossed = view.eliminated.includes(id);
  const locked = room.busy || room.network !== 'online';
  async function act(type: 'select'|'toggle'|'guess') {
    if (await room.send({type, characterId: id})) onClose();
  }
  return <Dialog title={c.name} onClose={onClose}>
    <div className="character-zoom"><Portrait id={id} alt={'Портрет: ' + c.name} eager/></div>
    {lobby ? <p>{view.ownSecret === id ? 'Это твой тайный персонаж. Друг не видит твой выбор.' : 'Сделать этого персонажа своим секретом? Друг не увидит твой выбор.'}</p>
    : confirm ? <p>Думаешь, друг загадал этого персонажа? Если ошибёшься, ход перейдёт к другу.</p>
    : <p>{crossed ? 'Эта карточка зачёркнута на твоём поле.' : 'Рассмотри портрет. Если ответ друга не подходит, карточку можно зачеркнуть.'}</p>}
    {room.error && <p className="notice error" role="alert">{room.error}</p>}
    <div className="dialog-actions">
    {lobby ?
      <button type="button" className="btn primary" disabled={locked} data-testid="confirm-secret" onClick={() => act('select')}>{view.ownSecret === id ? 'Оставить этого героя' : 'Загадать персонажа'}</button> :
      confirm && canGuess ? <>
        <button type="button" className="btn primary" disabled={locked} data-testid="confirm-guess" onClick={() => act('guess')}>Да, это {c.name}!</button>
        <button type="button" className="btn ghost" onClick={() => setConfirm(false)}>Пока не угадывать</button></> :
      <>
        <button type="button" className="btn secondary" disabled={locked} data-testid="toggle-character" onClick={() => act('toggle')}>{crossed ? 'Вернуть на поле' : 'Зачеркнуть карточку'}</button>
        {canGuess && <button className="btn primary" disabled={locked} data-testid="guess-character" onClick={() => setConfirm(true)}>Назвать этого персонажа</button>}
      </>}
    </div>
  </Dialog>;
}
