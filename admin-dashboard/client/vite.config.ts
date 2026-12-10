import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const clientDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(clientDir, '..');

export default defineConfig(({ mode }) => ({
  root: clientDir,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@shared': path.resolve(rootDir, 'shared/src'),
      '@': path.resolve(clientDir, 'src'),
      '@publication': path.resolve(rootDir, '../data-base/scripts/lib/dashboard-publication.mjs'),
    },
  },
  server: {
    port: 5173,
    fs: { allow: [rootDir, path.resolve(rootDir, '../data-base')] },
    proxy: mode === 'firebase' || mode === 'firebase-emulator' ? undefined : {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/media': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        bypass(request) {
          if (request.url === '/media' && request.headers.accept?.includes('text/html')) {
            return '/index.html';
          }
        },
      },
    },
  },
  build: {
    outDir: path.resolve(rootDir, 'dist/client'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          if (mode === 'firebase' || mode === 'firebase-emulator') {
            if (id.includes('node_modules/@firebase/firestore/')) return 'firestore';
            if (id.includes('node_modules/@firebase/auth/')) return 'firebase-auth';
            if (id.includes('node_modules/@firebase/ai/')) return 'firebase-ai';
          }
          if (
            id.includes('node_modules/prosemirror-') ||
            id.includes('node_modules/@tiptap/core') ||
            id.includes('node_modules/@tiptap/pm') ||
            id.includes('node_modules/@tiptap/starter-kit') ||
            id.includes('node_modules/@tiptap/extension-')
          ) {
            return 'editor-vendor';
          }
        },
      },
    },
  },
}));
