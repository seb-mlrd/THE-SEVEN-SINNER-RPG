/// <reference types="vitest/config" />
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  build: {
    // Phaser seul pèse ~1,3 Mo : l'avertissement par défaut (500 ko) n'est pas pertinent.
    chunkSizeWarningLimit: 1600,
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
