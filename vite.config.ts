import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// Keep in sync with compilerOptions.paths in tsconfig.app.json
const srcDir = (dir = '') => fileURLToPath(new URL(`./src/${dir}`, import.meta.url))

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  resolve: {
    alias: {
      '@': srcDir(),
      '@components': srcDir('components'),
      '@features': srcDir('features'),
      '@hooks': srcDir('hooks'),
      '@styles': srcDir('styles'),
      '@utils': srcDir('utils'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
  server: {
    // Forward API calls to the FastAPI server (see api/README.md) so the
    // browser sees one origin and no CORS setup is needed in development
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})