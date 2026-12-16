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

        <figure className="rc-hero__figure cr-photo">
          <img src={mediaUrl('media/images/amamagdalena-mompox.png')} alt={l.heroAlt} width="2000" height="1125" />
          <span className="cr-photo__stamp">{l.fotoSello}</span>
          <figcaption><strong>{l.fotoTitulo}</strong><span>{l.heroCaption}</span></figcaption>
        </figure>
      </header>

      {/* 2 · Mompox como escala */}
      <Reveal>
        <section className="rc-section cr-route" aria-labelledby="cr-stop-title">
          <div className="cr-route__copy">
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
          </div>
          <div className="cr-vignettes" aria-label={l.ilustracionesTitulo}>
            {l.ilustraciones.map((item) => (
              <figure className={`cr-vignette cr-vignette--${item.id}`} key={item.id}>
                <div className="cr-vignette__crop">
                  <img src={mediaUrl('media/illustrations/crucero-magdalena.jpg')} alt={item.alt} loading="lazy" />
                </div>
                <figcaption>{item.texto}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      </Reveal>

      {/* 3 · Confirmar itinerario y condiciones */}
      <section className="rc-section cr-confirm" aria-labelledby="cr-confirm-title">
        <h2 id="cr-confirm-title" className="rc-section__title">{l.confirmaTitle}</h2>
        <p className="rc-section__lead">{l.confirma}</p>

        <div className="cr-confirm__grid">
          <aside className="rc-notice cr-notice">
            <h3 className="rc-notice__title">{l.avisoTitle}</h3>
            <p>{l.aviso}</p>
            <p className="cr-notice__report">
              <strong className="cr-notice__tag">{l.reporteEtiqueta}</strong> {l.reporte}
            </p>
          </aside>
          <figure className="cr-mompox-sketch">
            <div className="cr-vignette__crop cr-vignette__crop--town">
              <img src={mediaUrl('media/illustrations/crucero-magdalena.jpg')} alt={l.vistaAlt} loading="lazy" />
            </div>
            <figcaption>{l.vistaCaption}</figcaption>
          </figure>
        </div>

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
