import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const root = fileURLToPath(new URL('../', import.meta.url));
export function npm(cwd, args) {
  const cli = process.env.npm_execpath;
  if (!cli) throw new Error('Run this script through npm.');
  const result = spawnSync(process.execPath, [cli, ...args], { cwd, env: process.env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Command failed (${result.status}): npm ${args.join(' ')} in ${cwd}`);
}
export const game = name => path.join(root, 'games', name);
