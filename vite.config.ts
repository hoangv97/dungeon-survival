import { defineConfig } from 'vitest/config';

// Relative paths, so the built game works from any folder on any static host.
export default defineConfig({
  base: './',
  // Some tests play thousands of moves. This leaves room for a slow or busy computer.
  test: { testTimeout: 180_000 },
  // Vite compiles Preact's JSX itself, using the jsx settings in tsconfig.json.
});
