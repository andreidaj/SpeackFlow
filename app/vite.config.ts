import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { defineConfig } from 'vite'

// Conținutul stă în ../continut, în afara folderului aplicației.
// Modul „telefon” (npm run dev:telefon): https cu un certificat de test, vizibil în rețeaua de acasă,
// ca microfonul să meargă și pe telefon. Supabase din Docker e trimis mai departe prin /sb.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'telefon' ? [basicSsl({ name: 'speakflow-local' })] : [])],
  server: {
    fs: { allow: ['..'] },
    ...(mode === 'telefon'
      ? {
          host: true,
          proxy: { '/sb': { target: 'http://127.0.0.1:54321', changeOrigin: true, ws: true, rewrite: (p: string) => p.replace(/^\/sb/, '') } },
        }
      : {}),
  },
}))
