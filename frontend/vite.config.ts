import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: rootDir,
  envPrefix: ['VITE_', 'EXPO_PUBLIC_'],
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'src'),
    },
  },
  server: {
    port: 5174,
    host: true,
  },
  build: {
    outDir: path.resolve(rootDir, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/@firebase/firestore/')) return 'firestore';
          if (id.includes('node_modules/@firebase/auth/')) return 'firebase-auth';
          if (id.includes('node_modules/@firebase/ai/')) return 'firebase-ai';
          if (id.includes('node_modules/react-router')) return 'router';
          if (id.includes('node_modules/@tanstack/react-query')) return 'query';
        },
      },
    },
  },
});
