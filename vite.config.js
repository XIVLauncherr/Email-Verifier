import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // CRITICAL: makes all asset paths relative so Electron can load them from disk
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
})
