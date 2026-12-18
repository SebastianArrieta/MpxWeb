import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import DeCerca, { type Fiesta, type Seccion } from '../components/DeCerca'
import Flecha from '../components/Flecha'
import CalendarioEventos from '../components/CalendarioEventos'
import '../styles/carreras.css'

/* Eventos: arriba el calendario mensual con las fechas; debajo un mosaico
   (mismo diseño de Mompox de cerca) con las fiestas, carreras y ferias del
   año, empezando por el Santísimo Cristo. Cada cuadro
   abre el visor; los que tienen página propia (Semana Santa, Festival de Jazz,
   Carreras, Mompox Midnight) enlazan a ella en vez de repetir su contenido. */
export default function Eventos() {
  const { labels } = useApp()
  const l = labels.eventos
  const fiestas = l.fiestas
  const calendario: Seccion[] = [
    {
      id: 'calendario',
      title: fiestas.title,
      text: fiestas.text,
      lugares: [],
      detalles: [],
      fiestas: fiestas.items as Fiesta[],
    },
  ]

  return (
    <div className="page de-cerca eventos-fiestas">
      <header className="page-header">
        <p className="page-header__eyebrow">{l.eyebrow}</p>
        <h1>{l.title}</h1>
        <p>{l.tagline}</p>
      </header>
      <CalendarioEventos />
      <Reveal>
        <DeCerca secciones={calendario} />
      </Reveal>
      <p className="eventos-fiestas__fuente">
        {fiestas.fuente}{' '}
        <a href={fiestas.fuenteLink} target="_blank" rel="noreferrer">
          {fiestas.fuenteLinkLabel} <Flecha dir="ext" />
        </a>
      </p>
    </div>
  )
}
