import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(),
    tailwindcss(),
  ],
  server: {
    // In development, send /api calls to the local API server (npm run api).
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
