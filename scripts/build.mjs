import { game, npm } from './run.mjs';

npm(game('bingo'), ['run', 'build:client', '--', '--mode', 'family', '--base', '/bingo/']);
npm(game('bingo'), ['exec', '--', 'tsup', 'server/app.ts', '--format', 'esm', '--platform', 'node', '--target', 'node20', '--out-dir', 'dist-family-server', '--clean']);
npm(game('battleship'), ['run', 'build', '--', '--configuration', 'production', '--base-href', '/battleship/', '--define', 'BATTLESHIP_FAMILY=true']);
npm(game('wizard'), ['run', 'build:client', '--', '--mode', 'family', '--base', '/wizard/']);
npm(game('wizard'), ['exec', '--', 'tsup', 'server/app.ts', '--format', 'esm', '--platform', 'node', '--target', 'node20', '--out-dir', 'dist-family-server', '--clean']);
