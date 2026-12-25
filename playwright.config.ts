import { defineConfig } from '@playwright/test'

const PORT = Number(process.env.PORT ?? 5321)

/** Runs the real pages and the real server, with stand-in answers in place of Sarvam. */
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  // Each worker is a browser of its own. More of them need more memory.
  workers: Number(process.env.WORKERS ?? 2),
  reporter: 'list',
  // On a busy laptop the browser itself can hold a request for some seconds before it sends it.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  outputDir: 'node_modules/.playwright',
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...(process.env.CI ? {} : { channel: 'chrome' }),
    permissions: ['microphone'],
    // Requests that go through a service worker cannot be watched or answered by a test.
    serviceWorkers: 'block',
    launchOptions: {
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
    },
  },
  projects: [
    { name: 'phone', use: { viewport: { width: 360, height: 780 }, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `node scripts/standin-clips.ts --if-missing && npm run -s build -- --logLevel error && vite preview --port ${PORT} --strictPort`,
    env: { STANDIN: '1', CLOUDFLARE_INCLUDE_PROCESS_ENV: 'true', ROUND_SECRET: 'browser-tests' },
    port: PORT,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
