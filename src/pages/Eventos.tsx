import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import { mediaUrl } from '../helpers/mediaUrl'

export default function Eventos() {
  const { labels } = useApp()
  const l = labels.eventos
  const races = l.carreras

  return (
    <div className="page">
      <header className="page-header">
        <p className="page-header__eyebrow">{l.eyebrow}</p>
        <h1>{l.title}</h1>
        <p>{l.tagline}</p>
      </header>
      <div className="home__start-grid event-overview-grid">
        <Reveal className="event-overview-grid__wide">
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
              <span className="start-card__more">{labels.comunes.explorar} ↗</span>
            </span>
          </Link>
        </Reveal>
      </div>
    </div>
  )
}
