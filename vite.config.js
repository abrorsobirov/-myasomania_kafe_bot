import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        app: resolve(import.meta.dirname, 'index.html'), // Telegram mini app (/)
        site: resolve(import.meta.dirname, 'site/index.html'), // cafe website (/site)
      },
    },
  },
  server: {
    proxy: { '/api': 'http://localhost:3000' },
  },
});
