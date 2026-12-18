import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ScrollToTop from './components/ScrollToTop'
import Home from './pages/Home'
import EventoDetalle from './pages/EventoDetalle'
import NotFound from './pages/NotFound'

// Home (the usual landing page) and NotFound stay in the main bundle; every
// other page is its own chunk, with its styles, loaded on first visit. The
// Suspense boundary that covers them lives in Layout.
const Eventos = lazy(() => import('./pages/Eventos'))
const QueVer = lazy(() => import('./pages/QueVer'))
const Tours = lazy(() => import('./pages/Tours'))
const Contacto = lazy(() => import('./pages/Contacto'))
const Historia = lazy(() => import('./pages/Historia'))
const ComoLlegar = lazy(() => import('./pages/ComoLlegar'))
const Itinerarios = lazy(() => import('./pages/Itinerarios'))
const Carreras = lazy(() => import('./pages/Carreras'))
const Midnight = lazy(() => import('./pages/Midnight'))
const Cruceros = lazy(() => import('./pages/Cruceros'))
const GuiaPractica = lazy(() => import('./pages/GuiaPractica'))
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
    <Route path="mapa" element={<Mapa />} />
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
