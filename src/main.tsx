import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import App from './App'
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/flecha.css'
import './styles/index.css'
import './styles/mompox.css'
import './styles/chrome.css'
import './styles/home-editorial.css'
import './styles/pages-polish.css'
import './styles/historia-rio.css'
import './styles/historia-relato.css'
import './styles/historia-simbolos.css'
import './styles/festijazz.css'
import './styles/de-cerca.css'
import './styles/semana-santa.css'
import './styles/semana-santa-tradiciones.css'
import './styles/marchas.css'
import './styles/portada.css'
import './styles/guia.css'
import './styles/como-llegar.css'
import './styles/itinerarios.css'
import './styles/tours.css'
import './styles/carreras.css'
import './styles/eventos-calendario.css'
import './styles/carreras-noche.css'
import './styles/midnight.css'
import './styles/cruceros.css'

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
