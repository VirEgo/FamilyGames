import { root, game, npm } from './run.mjs';
import path from 'node:path';

for (const cwd of [game('bingo'), game('battleship'), path.join(game('battleship'), 'server'), game('wizard')]) {
  npm(cwd, ['ci', '--include=dev', '--no-fund']);
}
