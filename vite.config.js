import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  test: {
    coverage: {
  include: ['src/**/*.{js,jsx}'],
  exclude: ['src/main.jsx', 'src/test/**', 'src/**/*.test.{js,jsx}'],
},
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
    include: ['src/**/*.test.{js,jsx}'],
    css: false,
  },
})