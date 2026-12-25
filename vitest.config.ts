import { cloudflareTest } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } },
      {
        plugins: [
          cloudflareTest({
            main: './worker/index.ts',
            miniflare: {
              compatibilityDate: '2026-12-01',
              durableObjects: {
                COMICS: { className: 'ComicRoom', useSQLite: true },
                LEDGER: { className: 'Ledger', useSQLite: true },
                GATE: { className: 'Gate', useSQLite: true },
              },
              // Fixed values, so a local .env never changes a test.
              bindings: {
                SARVAM_API_KEY: 'test-key',
                EXPRESSIVE_TTS_MODEL: 'test:expressive',
                ROUND_SECRET: 'test-round-secret',
                FAMILY_CODE: 'aam-raja',
              },
            },
          }),
        ],
        test: { name: 'worker', include: ['tests/worker/**/*.test.ts'] },
      },
    ],
  },
})
