import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const backend = `http://127.0.0.1:${process.env.PORT || 3003}`;
export default defineConfig(({mode}) => {
  const configuredOrigin = loadEnv(mode, process.cwd(), 'VITE_').VITE_SERVER_URL?.trim();
  if (configuredOrigin) {
    const url = new URL(configuredOrigin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.pathname !== '/' || url.search || url.hash) {
      throw new Error('VITE_SERVER_URL должен содержать только HTTP(S) origin без пути.');
    }
  }
  return {
    plugins: [react()],
    base: './',
    resolve: { alias: {'@shared': fileURLToPath(new URL('./shared', import.meta.url))} },
    server: {
      host: true, port: 5175, strictPort: true,
      proxy: {
        '/api': {target: backend, changeOrigin: true},
        '/socket.io': {target: backend, ws: true, changeOrigin: false}
      }
    },
    build: {target: 'es2022', sourcemap: true},
    test: {environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 20000, hookTimeout: 20000}
  };
});
