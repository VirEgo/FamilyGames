import { QUESTIONS, type QuestionId } from '../../shared/catalog';
import type { RoomController } from '../net/useRoom';
import { Dialog } from './Dialog';
export function Questions({room, onClose}: {room: RoomController; onClose: () => void}) {
  const view = room.view!;
  const asked = new Set(view.history.filter(h => h.kind === 'answer' && h.by === view.self).map(h => h.kind === 'answer' ? h.questionId : null));
  async function ask(id: QuestionId) { if (await room.send({type:'ask', questionId:id})) onClose(); }
  return <Dialog title="Какой вопрос задать?" onClose={onClose} wide>
    <p>Выбери один признак. Друг ответит «да» или «нет».</p>
    {room.error && <p className="notice error" role="alert">{room.error}</p>}
    <div className="question-list">{QUESTIONS.map(q => <button key={q.id} type="button"
      disabled={asked.has(q.id) || room.busy || room.network !== 'online'}
      data-testid={'question-' + q.id} onClick={() => ask(q.id)}>{q.text}{asked.has(q.id) && <small>Уже задан</small>}</button>)}</div>
  </Dialog>;
}
