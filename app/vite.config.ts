import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Conținutul stă în ../continut, în afara folderului aplicației.
export default defineConfig({
  plugins: [react()],
  server: { fs: { allow: ['..'] } },
})
