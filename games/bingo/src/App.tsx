import { Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RoomPage } from './pages/RoomPage';

import { onlineUnavailable } from './lib/deployment';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        <div className="ambient" aria-hidden="true">
          <span className="ambient__blob ambient__blob--one" />
          <span className="ambient__blob ambient__blob--two" />
          <span className="ambient__blob ambient__blob--three" />
          <span className="ambient__dots" />
        </div>

        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/room/:code" element={onlineUnavailable ? (
            <NotFoundPage eyebrow="Онлайн-игра" title="Игровой сервер пока не подключён"
              description="Войти в онлайн-комнату сейчас нельзя. Попробуйте открыть эту ссылку позже." />
          ) : <RoomPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
    </MotionConfig>
  );
}
