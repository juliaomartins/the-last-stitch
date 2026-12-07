import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // The default forks pool fails to start test files on Windows with Node 24.
    pool: 'threads',
  },
});
