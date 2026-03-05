import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.{mjs,js}'],
    environment: 'node',
    setupFiles: ['./test/setup.mjs'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.{mjs,jsx}'],
      exclude: ['src/**/*.test.{mjs,js}', 'src/_locales/**'],
    },
  },
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'preact',
  },
})
