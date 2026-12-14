import { defineConfig } from 'vitest/config';

// Unit tests only cover pure logic in src/ (no browser needed).
// Playwright end-to-end tests live in /e2e and are run separately.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
