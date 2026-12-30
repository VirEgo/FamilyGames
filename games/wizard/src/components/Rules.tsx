import { Dialog } from './Dialog';
export function Rules({onClose}: {onClose: () => void}) {
  return <Dialog title="Как играть" onClose={onClose}>
    <ol className="steps-list">
      <li><strong>Загадайте по персонажу.</strong> Каждый выбирает героя из мира Гарри Поттера на своём экране. Не показывай другу, кого загадал.</li>
      <li><strong>Спрашивайте по очереди.</strong> Например: «У персонажа есть очки?» Смотри на свой портрет и отвечай «да» или «нет». Книги знать не нужно.</li>
      <li><strong>Угадай секрет друга.</strong> Зачёркивай неподходящие карточки сам или включи подсказку. Когда уверен, назови персонажа вместо вопроса.</li>
    </ol>
    <p className="rule-note">Угадал первым — победил! Ошибся — игра продолжается, ход переходит другу.</p>
    <button className="btn primary" type="button" onClick={onClose}>Всё понятно</button>
  </Dialog>;
}
