import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Publishing a subdirectory rather than the repo root is deliberate and
    // predates this build: the root ships supabase/migrations -- the schema and
    // every RLS policy -- and would ship the roster spreadsheets if one were
    // ever committed by mistake. See .github/workflows/main_vmpgiaoly.yml.
    outDir: 'dist',
    // Off until an error tracker (Sentry, Phase 3) exists to consume them.
    // Until then it is ~1MB of dead weight on every deploy; the source is
    // public on GitHub anyway.
    sourcemap: false,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    css: true,
  },
});
