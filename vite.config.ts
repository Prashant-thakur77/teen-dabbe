import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { offline } from './offline/plugin.ts'

export default defineConfig({
  // Fonts and pictures stay files, so the page needs no exception in its security policy.
  build: { assetsInlineLimit: 0 },
  // With stand-in answers nothing is kept between runs, so yesterday's daily limits never fail a test.
  plugins: [react(), cloudflare({ persistState: process.env.STANDIN !== '1' }), offline()],
})
