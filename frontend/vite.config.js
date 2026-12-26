import process from "node:process"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Prevent stale deployment settings from sending preview traffic to the retired API.
if (process.env.VITE_API_URL?.replace(/\/+$/, '') === 'https://chat-app-api-59jt.onrender.com') {
  process.env.VITE_API_URL = 'https://silence91169-chat-api.onrender.com'
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    // Generate clean paths for deployment
    rollupOptions: {
      output: {
        manualChunks: undefined,
      }
    }
  }
})
