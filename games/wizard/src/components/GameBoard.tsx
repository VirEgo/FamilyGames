import { useRef, useState } from 'react';
import { getQuestion, hasTrait, CHARACTERS, QUESTIONS, type QuestionId, type CharacterId } from '../../shared/catalog';
import { otherSeat, type RoomView } from '../../shared/protocol';
import type { RoomController } from '../net/useRoom';
import { CharacterGrid } from './CharacterGrid';
import { CharacterDialog } from './CharacterDialog';
import { Questions } from './Questions';
import { Portrait, characterName } from './Portrait';
import { Eye, EyeOff } from 'lucide-react';

function History({view}: {view:RoomView}) {
  const entries = [...view.history].reverse();
  const entryContent = (entry:RoomView['history'][number]) => entry.kind==='answer'
    ? <span>{getQuestion(entry.questionId).text} <b className={entry.answer?'yes-tag':'no-tag'}>{entry.answer?'Да':'Нет'}</b></span>
    : <span>{characterName(entry.characterId)}? <b className={entry.correct?'yes-tag':'no-tag'}>{entry.correct?'Да':'Нет'}</b></span>;
  return <section className="journal" aria-label="История вопросов"><h3>История ходов</h3>
    {entries.length ? <><div className="journal-entry"><small>{entries[0].by===view.self?'Твой ход':'Ход друга'}</small>{entryContent(entries[0])}</div>
      {entries.length>1 && <details><summary>Предыдущие ходы ({entries.length-1})</summary><ol reversed>{entries.slice(1).map((entry,i)=>
        <li key={entries.length-i}><small>{entry.by===view.self?'Твой ход':'Ход друга'}</small>{entryContent(entry)}</li>)}</ol></details>}</> :
      <p className="journal-entry empty">Здесь появятся вопросы и ответы.</p>}</section>;
}
export function GameBoard({room}: {room:RoomController}) {
  const v=room.view!, me=v.self, them=otherSeat(me), ownTurn=v.turn===me, pending=v.pending;
  const answering=!!pending && pending.by!==me;
  const [questions,setQuestions]=useState(false), [secret,setSecret]=useState(()=>matchMedia('(min-width: 761px)').matches), [guessMode,setGuessMode]=useState(false);
  const [pick,setPick]=useState<CharacterId|null>(null), [selectedQ,setQ]=useState<QuestionId|''>('');
  const boardRef=useRef<HTMLElement>(null);
  const disabled=room.busy || room.network!=='online' || !v.players[them]?.online;
  const askable=!pending && ownTurn;
  const asked = new Set(v.history.flatMap(h => h.kind === 'answer' && h.by===me ? [h.questionId] : []));
  const pickOne=(id:CharacterId)=>{room.setError('');setPick(id);};
  function beginGuess() {
    setGuessMode(true); room.setError('');
    boardRef.current?.scrollIntoView({block:'start',behavior:'instant'});
    boardRef.current?.querySelector<HTMLButtonElement>('.character-card')?.focus({preventScroll:true});
  }
  async function openOrAsk() {
    room.setError('');
    if (!selectedQ) {setQuestions(true); return;}
    if (await room.send({type:'ask',questionId:selectedQ})) setQ('');
  }
  return <main className="game-screen">
    <div className="board-layout">
      <section ref={boardRef} className="board-area" aria-labelledby="board-title">
        <div className="board-toolbar"><h1 id="board-title">Кого загадал соперник?</h1><div className="board-filters"><span className="count">{CHARACTERS.length-v.eliminated.length} из {CHARACTERS.length}</span>
          <label className="auto-filter"><input data-testid="auto-filter" type="checkbox" checked={v.autoFilter} disabled={disabled}
            onChange={e=>room.send({type:'auto',enabled:e.currentTarget.checked})}/><span className="switch" aria-hidden="true"/><span>Автофильтр</span></label></div></div>
        {guessMode && askable && <div className="guess-banner" role="status">Кого загадал друг? Выбери портрет.<button onClick={()=>setGuessMode(false)}>Отмена</button></div>}
        <CharacterGrid onPick={pickOne} eliminated={v.eliminated}/>
      </section>
      <aside className="game-side" aria-label="Управление игрой">
        <div className="turn-heading"><h2 aria-live="polite">{answering?'Тебе вопрос!':pending?'Ждём ответ':ownTurn?'Твой ход':'Ход друга'}</h2>
          <p>{answering?'Ответь другу по своему портрету.':pending?'Друг рассматривает своего персонажа.':ownTurn?'Задай вопрос или угадай героя.':(v.players[them]?.name || 'Друг')+' выбирает свой ход.'}</p></div>
        {v.ownSecret && <section className={'secret-block'+(secret?' revealed':'')}>
          {secret && <div className="own-hero-image"><Portrait id={v.ownSecret} eager/></div>}
          <button className="secret-toggle" type="button" aria-label={secret?'Спрятать своего персонажа':'Показать своего персонажа'} aria-expanded={secret} onClick={()=>setSecret(!secret)}>
            <span>Твой персонаж</span>{secret&&<strong>{characterName(v.ownSecret)}</strong>}{secret?<EyeOff/>:<Eye/>}</button></section>}
        <section className="turn-controls" aria-label="Действия игрока">
          {pending && <p className="pending-text">{getQuestion(pending.questionId).text}</p>}
          {answering && pending && <><div className="yes-no"><button className="btn answer-yes" disabled={disabled} data-testid="answer-yes" onClick={()=>room.send({type:'answer',yes:true})}>Да</button>
              <button className="btn answer-no" disabled={disabled} data-testid="answer-no" onClick={()=>room.send({type:'answer',yes:false})}>Нет</button></div>
              {v.ownSecret && <details className="answer-help"><summary>Подсказка к ответу</summary><p>На твоём портрете: <strong>{hasTrait(v.ownSecret,pending.questionId)?'да':'нет'}</strong>.</p></details>}</>}
          {askable && <div className="turn-actions">
            <label htmlFor="available-questions" className="sr-only">Выбери вопрос про внешность</label>
            <select id="available-questions" value={selectedQ} disabled={disabled} onChange={e=>setQ(e.target.value as QuestionId|'')}>
              <option value="">Спроси про внешность</option>{QUESTIONS.map(q=><option key={q.id} value={q.id} disabled={asked.has(q.id)}>{q.text}</option>)}</select>
            <button className="btn primary" data-testid="ask-question" disabled={disabled} onClick={openOrAsk}>Задать вопрос</button>
            <button className="btn secondary" data-testid="begin-guess" disabled={disabled} onClick={beginGuess}>Угадать персонажа</button></div>}
          {!askable&&!pending&&<p className="waiting-copy">Пока друг думает, можно рассмотреть портреты и зачеркнуть неподходящие.</p>}
          {!v.players[them]?.online && <p className="notice" role="status">Друг потерял связь. Ждём возвращения…</p>}
          {room.error && !pick && !questions && <p className="notice error" role="alert">{room.error}</p>}
        </section>
        <History view={v}/>
      </aside>
    </div>
    {questions && askable && <Questions room={room} onClose={()=>setQuestions(false)}/>}
    {pick && <CharacterDialog key={pick} id={pick} room={room} guessMode={guessMode && askable} onClose={()=>{setPick(null);setGuessMode(false);}}/>}
  </main>;
}
