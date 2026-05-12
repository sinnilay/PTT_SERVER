import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron'
import renderer from 'vite-plugin-electron-renderer'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    electron([
      {
        // Main process - runs in Node context, ESM is fine
        entry: 'electron/main.ts',
        vite: {
          build: {
            rollupOptions: {
              external: ['mysql2', 'mysql2/promise', '@discordjs/opus'],
            },
          },
        },
      },
      {
        // Preload MUST be CommonJS so Electron's sandboxed renderer can load it
        entry: 'electron/preload.ts',
        vite: {
          build: {
            rollupOptions: {
              output: {
                format: 'cjs',
                entryFileNames: '[name].js',
              },
            },
          },
        },
        onstart(options) {
          options.reload()
        },
      },
    ]),
    renderer(),
  ],
})
