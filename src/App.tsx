import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ScrollToTop from './components/ScrollToTop'
import Home from './pages/Home'
import Eventos from './pages/Eventos'
import QueVer from './pages/QueVer'
import Tours from './pages/Tours'
import Contacto from './pages/Contacto'
import Historia from './pages/Historia'
import ComoLlegar from './pages/ComoLlegar'
import Itinerarios from './pages/Itinerarios'
import EventoDetalle from './pages/EventoDetalle'
import Carreras from './pages/Carreras'
import Midnight from './pages/Midnight'
import Cruceros from './pages/Cruceros'
import NotFound from './pages/NotFound'
import GuiaPractica from './pages/GuiaPractica'

const Mapa = lazy(() => import('./pages/Mapa'))

/**
 * Las mismas páginas en dos idiomas: español en la raíz e inglés bajo /en.
 * Rutas relativas para poder montarlas en ambos prefijos.
 */
const pages = (
  <>
    <Route index element={<Home />} />
    <Route path="historia" element={<Historia />} />
    <Route path="eventos" element={<Eventos />} />
    <Route path="semana-santa" element={<EventoDetalle tipo="semanaSanta" />} />
    <Route path="festival-jazz" element={<EventoDetalle tipo="festivalJazz" />} />
    <Route path="carreras" element={<Carreras />} />
    <Route path="mompox-midnight" element={<Midnight />} />
    <Route path="que-ver" element={<QueVer />} />
    <Route
      path="mapa"
      element={
        <Suspense fallback={<p className="map-loading" role="status">Cargando mapa…</p>}>
          <Mapa />
        </Suspense>
      }
    />
    <Route path="tours" element={<Tours />} />
    <Route path="cruceros" element={<Cruceros />} />
    <Route path="galeria" element={<QueVer />} />
    <Route path="como-llegar" element={<ComoLlegar />} />
    <Route path="itinerarios" element={<Itinerarios />} />
    <Route path="guia-practica" element={<GuiaPractica />} />
    <Route path="contacto" element={<Contacto />} />
    <Route path="*" element={<NotFound />} />
  </>
)

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route path="en">{pages}</Route>
          <Route path="/">{pages}</Route>
        </Route>
      </Routes>
    </>
  )
}
