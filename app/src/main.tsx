import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App.tsx'
import { installTilt } from './lib/fx'
import { applyPalette } from './lib/theme'
import { restore } from './account'
import { loadContent } from './content/load'
import { installSupabaseAI } from './ai/supabase'

applyPalette()
installTilt()
installSupabaseAI()

async function boot() {
  await Promise.all([loadContent(), restore()])
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
boot()
