import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
// Site-wide styles. They are imported before App so they always come first in
// the cascade; each page and component imports its own stylesheet, which Vite
// ships in that page's chunk (see App.tsx).
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/flecha.css'
import './styles/index.css'
import './styles/mompox.css'
import './styles/chrome.css'
import './styles/pages-polish.css'
import './styles/historia-rio.css'
import './styles/marchas.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* basename: permite publicar en una subcarpeta (p. ej. GitHub Pages: /MpxWeb/). */}
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/+$/, '') || undefined}>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </StrictMode>,
)
