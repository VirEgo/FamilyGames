import { fileURLToPath, URL } from 'node:url';
import { loadEnv } from 'vite';
import { httpOrigin } from './shared/httpOrigin.ts';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const backend = `http://127.0.0.1:${process.env.PORT || 3001}`;

export default defineConfig(({ mode }) => {
  const backendOrigin = loadEnv(mode, process.cwd(), 'VITE_').VITE_SERVER_URL?.trim();
  if (backendOrigin) httpOrigin(backendOrigin); // Fail invalid deployment configuration at build time.
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
      },
    },
    server: {
      host: true,
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: backend,
          changeOrigin: true,
        },
        '/socket.io': {
          target: backend,
          ws: true,
          changeOrigin: false, // Keep Host aligned with the browser's Origin on proxied upgrades.
        },
      },
    },
    build: {
      target: 'es2022',
      sourcemap: true,
    },
    test: {
      environment: 'node',
      include: ['tests/**/*.test.ts'],
      testTimeout: 20_000,
      hookTimeout: 20_000,
    },
  };
});
