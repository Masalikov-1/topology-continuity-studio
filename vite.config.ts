import { defineConfig } from 'vite';

export default defineConfig({
  base: '/topology-continuity-studio/',

  server: {
    host: '0.0.0.0'
  },

  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        laboratory: 'laboratory/index.html'
      }
    }
  }
});
