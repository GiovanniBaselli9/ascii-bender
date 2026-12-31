import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/ascii-bender/',
  // Pure logic tests run with no DOM. Individual tests that need the DOM can
  // opt in per-file with:  // @vitest-environment jsdom
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
