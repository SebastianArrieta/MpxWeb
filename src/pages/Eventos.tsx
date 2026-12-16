import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import { mediaUrl } from '../helpers/mediaUrl'
import DeCerca, { type Fiesta, type Seccion } from '../components/DeCerca'
import Flecha from '../components/Flecha'

export default function Eventos() {
  const { labels } = useApp()
  const l = labels.eventos
  const races = l.carreras
  const mid = l.midnight
  const fiestas = l.fiestas
  const calendario: Seccion[] = [
    {
      id: 'fiestas',
      title: fiestas.title,
      text: fiestas.text,
      lugares: [],
      detalles: [],
      fiestas: fiestas.items as Fiesta[],
    },
  ]

  return (
    <div className="page">
      <header className="page-header">
        <p className="page-header__eyebrow">{l.eyebrow}</p>
        <h1>{l.title}</h1>
        <p>{l.tagline}</p>
      </header>
      <div className="home__start-grid event-overview-grid event-overview-grid--pares">
        <Reveal>
          <Link to="/carreras" className="start-card start-card--races">
            <span className="start-card__image">
              <img src={mediaUrl(races.image)} alt="" loading="lazy" />
              <span className="start-card__note">{races.imageNote}</span>
            </span>
            <span className="start-card__copy">
              <span className="event-card__tag">{l.tags.carreras}</span>
              <strong>{races.title}</strong>
              <span>{races.tagline}</span>
              <span className="race-chips">
                {races.chips.map((chip) => (
                  <span key={chip} className="race-chip">{chip}</span>
                ))}
              </span>
              <span className="race-years">
                <span className="race-years__label">{races.yearsLabel}</span>
                {races.years.map((year) => (
                  <span key={year} className="race-years__year">{year}</span>
                ))}
              </span>
              <span className="start-card__more">{labels.comunes.explorar} <Flecha dir="ext" /></span>
            </span>
          </Link>
        </Reveal>
        <Reveal delay={0.08}>
          <Link to="/mompox-midnight" className="start-card start-card--midnight">
            <span className="start-card__image">
              <span className="mn-card__arte" aria-hidden="true">
                <span className="mn-bombillos">
                  {Array.from({ length: 7 }, (_, i) => (
                    <span key={i} className="mn-bombillo" style={{ left: `${8 + i * 14}%`, ['--d' as string]: `${(i % 3) * -0.8}s`, ['--y' as string]: `${[0.8, 1.8, 2.4, 2.5, 2.1, 1.4, 0.9][i]}rem` }} />
                  ))}
                </span>
                <span className="mn-card__titulo">Mompox <span>Midnight</span></span>
              </span>
              <span className="start-card__note">{mid.nota}</span>
            </span>
            <span className="start-card__copy">
              <span className="event-card__tag">{l.tags.midnight}</span>
              <strong>{mid.title}</strong>
              <span>{mid.tagline}</span>
              <span className="race-chips">
                {mid.chips.map((chip) => (
                  <span key={chip} className="race-chip">{chip}</span>
                ))}
              </span>
              <span className="start-card__more">{labels.comunes.explorar} <Flecha dir="ext" /></span>
            </span>
          </Link>
        </Reveal>
      </div>

      <div className="de-cerca eventos-fiestas">
        <DeCerca secciones={calendario} />
        <p className="eventos-fiestas__fuente">
          {fiestas.fuente}{' '}
          <a href={fiestas.fuenteLink} target="_blank" rel="noreferrer">
            {fiestas.fuenteLinkLabel} <Flecha dir="ext" />
          </a>
        </p>
      </div>
    </div>
  )
}
