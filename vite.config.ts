import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Forward API calls to the Spring Boot backend during development
    proxy: {
      '/api': process.env.API_URL ?? 'http://127.0.0.1:8080',
    },
  },
})
