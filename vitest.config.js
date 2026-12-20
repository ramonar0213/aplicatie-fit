import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.js'],
    coverage: {
      include: ['src/nutrition.js', 'src/foods.js', 'src/dates.js', 'src/storage.js'],
      thresholds: { lines: 90, functions: 90, branches: 85 },
    },
  },
});
