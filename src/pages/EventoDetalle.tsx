import { lazy } from 'react'

// Each experience is its own chunk: a Semana Santa visit does not download the
// Festijazz page, and vice versa. Layout's Suspense shows while it loads.
const FestijazzExperience = lazy(() => import('../components/FestijazzExperience'))
const SemanaSantaExperience = lazy(() => import('../components/SemanaSantaExperience'))

export default function EventoDetalle({ tipo }: { tipo: 'semanaSanta' | 'festivalJazz' }) {
  if (tipo === 'festivalJazz') {
    return <FestijazzExperience />
  }

  return <SemanaSantaExperience />
}
