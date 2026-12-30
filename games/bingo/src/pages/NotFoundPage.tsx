import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Brand } from '../components/Brand';
import { ItemArt } from '../components/ItemArt';

export interface NotFoundPageProps {
  eyebrow?: string;
  title?: string;
  description?: string;
}

export function NotFoundPage({
  eyebrow = 'Пусто, как в старом особняке',
  title = 'Такой страницы нет',
  description = 'Возможно, ссылка потерялась по дороге. Вернитесь на главную — там можно создать новую комнату или войти по коду.',
}: NotFoundPageProps) {
  return (
    <div className="simple-page">
      <header className="site-header container">
        <Brand />
      </header>

      <main className="simple-page__main container">
        <div className="empty-card empty-card--page">
          <div className="empty-card__art" aria-hidden="true">
            <span className="empty-card__ghost">
              <ItemArt id="ghost" />
            </span>
            <span className="empty-card__web">
              <ItemArt id="web" />
            </span>
            <span className="empty-card__star">
              <ItemArt id="star" />
            </span>
          </div>

          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="empty-card__text">{description}</p>

          <Link to="/" className="btn btn--primary">
            <ArrowLeft size={18} aria-hidden="true" />
            На главную
          </Link>
        </div>
      </main>
    </div>
  );
}
