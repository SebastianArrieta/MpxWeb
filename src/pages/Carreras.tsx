import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import { mediaUrl } from '../helpers/mediaUrl'

/* Carreras — Mompox 10K (2021, 2022) y Mompox 15K (2024, 2026).
   Página de archivo: todo dato sale de las fuentes enlazadas en
   content/es y content/en labels.json (sección "carreras"). La imagen es de contexto
   (la Albarrada), no una foto de las carreras. */

type Source = { id: string; corto: string; label: string; url: string }

function SourceLinks({ ids, sources, label }: { ids: string[]; sources: Record<string, Source>; label: string }) {
  return (
    <p className="rc-sources-inline">
      <span className="rc-sources-inline__label">{label}:</span>
      {ids.map((id) => (
        <a key={id} href={sources[id].url} target="_blank" rel="noreferrer">
          {sources[id].corto} <span aria-hidden="true">↗</span>
        </a>
      ))}
    </p>
  )
}

export default function Carreras() {
  const { labels } = useApp()
  const l = labels.carreras
  const eventos = labels.eventos.carreras
  const sources: Record<string, Source> = Object.fromEntries(l.fuentes.map((s) => [s.id, s]))

  return (
    <div className="page rc-page">
      {/* Cabecera */}
      <header className="rc-hero">
        <div className="rc-hero__copy">
          <p className="rc-eyebrow">{l.eyebrow}</p>
          <h1 className="rc-title">{l.title}</h1>
          <p className="rc-tagline">{l.tagline}</p>

          <ul className="rc-bibs" aria-label={l.distanciasTitle}>
            {l.distancias.map((d) => (
              <li key={d.valor} className={`rc-bib rc-bib--${d.valor.replace(/\W/g, '').toLowerCase()}`}>
                <span className="rc-bib__value">{d.valor}</span>
                <span className="rc-bib__text">{d.texto}</span>
              </li>
            ))}
          </ul>

          <p className="rc-years">
            <span className="rc-years__label">{l.yearsLabel}</span>
            <span className="rc-years__list">
              {l.years.map((year) => (
                <span key={year} className="rc-years__year">{year}</span>
              ))}
            </span>
          </p>
        </div>

        <figure className="rc-hero__figure">
          <img src={mediaUrl(eventos.image)} alt={l.heroAlt} width="1920" height="845" />
          <figcaption>{l.heroCaption}</figcaption>
        </figure>
      </header>

      {/* Cifras reportadas */}
      <Reveal>
        <section className="rc-stats" aria-labelledby="rc-stats-title">
          <h2 id="rc-stats-title" className="rc-stats__title">{l.statsTitle}</h2>
          <ul className="rc-stats__grid">
            {l.stats.map((s) => (
              <li key={s.valor} className="rc-stat">
                <span className="rc-stat__value">{s.valor}</span>
                <span className="rc-stat__text">{s.texto}</span>
                <SourceLinks ids={s.fuentes} sources={sources} label={l.fuenteLabel} />
              </li>
            ))}
          </ul>
          <p className="rc-stats__note">{l.statsNota}</p>
        </section>
      </Reveal>

      {/* Las dos carreras */}
      <section className="rc-section" aria-labelledby="rc-races-title">
        <h2 id="rc-races-title" className="rc-section__title">{l.carrerasTitle}</h2>
        <p className="rc-section__lead">{l.carrerasLead}</p>
        <div className="rc-cards">
          {l.cards.map((card, index) => (
            <Reveal key={card.id} delay={index * 0.1}>
              <article className={`rc-card rc-card--${card.id}`}>
                <header className="rc-card__head">
                  <span className="rc-card__value" aria-hidden="true">{card.valor}</span>
                  <div>
                    <p className="rc-card__state">{card.estado}</p>
                    <h3 className="rc-card__title">{card.title}</h3>
                  </div>
                </header>
                <p className="rc-card__intro">{card.intro}</p>
                <dl className="rc-facts">
                  {card.datos.map((d) => (
                    <div key={d.k} className="rc-facts__row">
                      <dt>{d.k}</dt>
                      <dd>{d.v}</dd>
                    </div>
                  ))}
                </dl>
                <SourceLinks ids={card.fuentes} sources={sources} label={l.fuenteLabel} />
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Línea de tiempo */}
      <section className="rc-section" aria-labelledby="rc-timeline-title">
        <h2 id="rc-timeline-title" className="rc-section__title">{l.lineaTitle}</h2>
        <ol className="rc-timeline">
          {l.linea.map((step, index) => (
            <li key={step.year} className="rc-timeline__item">
              <Reveal delay={index * 0.06}>
                <span className="rc-timeline__year">{step.year}</span>
                <div className="rc-timeline__body">
                  <p className="rc-timeline__date">{step.fecha}</p>
                  <h3 className="rc-timeline__title">{step.title}</h3>
                  <p className="rc-timeline__text">{step.texto}</p>
                  <SourceLinks ids={step.fuentes} sources={sources} label={l.fuenteLabel} />
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* Aviso y fuentes */}
      <section className="rc-section rc-notes" aria-labelledby="rc-sources-title">
        <aside className="rc-notice">
          <h2 className="rc-notice__title">{l.avisoTitle}</h2>
          <p>{l.aviso}</p>
        </aside>
        <div className="rc-sources">
          <h2 id="rc-sources-title" className="rc-section__title rc-section__title--sm">{l.fuentesTitle}</h2>
          <p className="rc-section__lead">{l.fuentesLead}</p>
          <ul className="rc-sources__list">
            {l.fuentes.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label} <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <nav className="rc-cta" aria-label={labels.eventos.title}>
        <Link to="/eventos" className="btn btn--primary">{l.cta.eventos}</Link>
        <Link to="/como-llegar" className="btn btn--ghost">{l.cta.comoLlegar}</Link>
      </nav>
    </div>
  )
}
