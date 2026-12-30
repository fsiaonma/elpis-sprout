import { localize } from './localize.mjs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
const path = (name) => fileURLToPath(new URL(name, import.meta.url))
export default defineConfig({
  root: path('./'),
  base: './',
  resolve: { alias: { $elpisCurl: path('demo/api.ts') } },
  plugins: [localize(), vue()],
  build: {
    outDir: path('../docs'),
    emptyOutDir: true,
    rollupOptions: { input: { main: path('index.html'), demo: path('demo/index.html') } },
  },
})
