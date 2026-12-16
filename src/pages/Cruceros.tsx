import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import { mediaUrl } from '../helpers/mediaUrl'

/* Cruceros fluviales — página informativa breve.
   Solo datos del operador y de dos reportes (ver "fuentes" en content/es y content/en labels.json,
   sección "cruceros"). No publica calendario, precios ni disponibilidad. El desplegable
   de fuentes reutiliza los estilos de /carreras (rc-sources__*). */

type Source = { id: string; label: string; url: string }

export default function Cruceros() {
  const { labels } = useApp()
  const l = labels.cruceros
  const fuentes: Source[] = l.fuentes
  const itinerario = fuentes.find((s) => s.id === 'amawaterways')

  return (
    <div className="page rc-page cr-page">
      {/* 1 · Introducción */}
      <header className="rc-hero">
        <div className="rc-hero__copy">
          <p className="rc-eyebrow">{l.eyebrow}</p>
          <h1 className="rc-title">{l.title}</h1>
          <p className="rc-tagline">{l.tagline}</p>

          <dl className="rc-facts cr-facts" aria-label={l.datosTitle}>
            {l.datos.map((d) => (
              <div key={d.k} className="rc-facts__row">
                <dt>{d.k}</dt>
                <dd>{d.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <figure className="rc-hero__figure">
          <img src={mediaUrl('media/images/rio-magdalena.jpg')} alt={l.heroAlt} width="2560" height="1440" />
          <figcaption>{l.heroCaption}</figcaption>
        </figure>
      </header>

      {/* 2 · Mompox como escala */}
      <Reveal>
        <section className="rc-section" aria-labelledby="cr-stop-title">
          <h2 id="cr-stop-title" className="rc-section__title">{l.escalaTitle}</h2>
          <p className="rc-section__lead">{l.escalaLead}</p>
          <ol className="cr-stops">
            {l.escala.map((s) => (
              <li key={s.etiqueta} className="cr-stop">
                <span className="cr-stop__day">{s.etiqueta}</span>
                <span className="cr-stop__text">{s.texto}</span>
              </li>
            ))}
          </ol>
          <p className="cr-land">
            {l.tierra}{' '}
            <Link to="/tours" className="cr-land__link">{l.toursLink}</Link>.
          </p>
        </section>
      </Reveal>

      {/* 3 · Confirmar itinerario y condiciones */}
      <section className="rc-section cr-confirm" aria-labelledby="cr-confirm-title">
        <h2 id="cr-confirm-title" className="rc-section__title">{l.confirmaTitle}</h2>
        <p className="rc-section__lead">{l.confirma}</p>

        <aside className="rc-notice cr-notice">
          <h3 className="rc-notice__title">{l.avisoTitle}</h3>
          <p>{l.aviso}</p>
          <p className="cr-notice__report">
            <strong className="cr-notice__tag">{l.reporteEtiqueta}</strong> {l.reporte}
          </p>
        </aside>

        {itinerario && (
          <p className="cr-cta">
            <a className="btn btn--primary" href={itinerario.url} target="_blank" rel="noreferrer">
              {l.itinerarioBoton} <span aria-hidden="true">↗</span>
            </a>
          </p>
        )}
      </section>

      {/* Fuentes: un solo desplegable, cerrado al cargar */}
      <section className="rc-section rc-sources" aria-labelledby="cr-sources-title">
        <h2 id="cr-sources-title" className="rc-section__title rc-section__title--sm">{l.fuentesTitle}</h2>
        <p className="rc-section__lead">{l.fuentesLead}</p>
        <details className="rc-sources__details">
          <summary className="btn btn--ghost rc-sources__toggle">{l.fuentesBoton}</summary>
          <div className="rc-sources__panel">
            <ul className="rc-sources__list">
              {fuentes.map((s) => (
                <li key={s.id}>
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.label} <span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </details>
      </section>
    </div>
  )
}
