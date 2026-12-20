import { defineConfig } from 'vite';

// Pe GitHub Pages aplicația stă la /aplicatie-fit/; local și în teste, la /.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
});
