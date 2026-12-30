import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import '@fontsource-variable/comfortaa';
import '@fontsource-variable/nunito';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/board.css';
import './styles/home.css';
import './styles/lobby.css';
import './styles/game.css';
import './styles/seasonal.css';
import App from './App';
import { unlockAudio } from './lib/sound';

import { isFamilyBuild, isPagesBuild } from './lib/deployment';

const Router = isPagesBuild ? HashRouter : BrowserRouter;
const container = document.getElementById('root');
if (!container) {
  throw new Error('Не найден корневой контейнер приложения');
}

createRoot(container).render(
  <Router basename={isFamilyBuild ? '/bingo' : undefined}>
    <App />
  </Router>,
);

const unlock = () => {
  unlockAudio();
  window.removeEventListener('pointerdown', unlock);
  window.removeEventListener('keydown', unlock);
};

window.addEventListener('pointerdown', unlock, { passive: true });
window.addEventListener('keydown', unlock);
