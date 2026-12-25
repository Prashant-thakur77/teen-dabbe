import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // With stand-in answers nothing is kept between runs, so yesterday's daily limits never fail a test.
  plugins: [react(), cloudflare({ persistState: process.env.STANDIN !== '1' })],
})
