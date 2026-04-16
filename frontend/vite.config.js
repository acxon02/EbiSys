import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      '.ngrok-free.dev',  // Permite todos los subdominios de ngrok
      '.ngrok.io',        // Permite todos los subdominios de ngrok.io
    ],
    proxy: {
      '/api': {
        target: '172.18.1.195:8000',  // Cambia esta IP por la de tu backend
        changeOrigin: true,
      }
    }
  }
})