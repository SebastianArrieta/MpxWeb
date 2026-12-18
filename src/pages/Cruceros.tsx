import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import { mediaUrl } from '../helpers/mediaUrl'
import Flecha from '../components/Flecha'
import '../styles/carreras.css'
import '../styles/cruceros.css'

/* Cruceros fluviales — "Cartel de travesía".
   Un cartel de época en acuarela: el crucero llegando a Mompox como encabezado,
   la escala del itinerario como una ruta sobre el río con boyas, viñetas a mano
   del barco y una regla de nivel del río para el aviso de calado.
   Solo datos del operador y de los reportes citados en "fuentes"
   (content/es y content/en labels.json, sección "cruceros"). No publica
   calendario, precios ni disponibilidad. El desplegable de fuentes reutiliza
   los estilos de /carreras (rc-sources__*). */

type Source = { id: string; label: string; url: string }

const VINETAS: Record<string, string> = {
  barco: 'media/illustrations/crucero-proa.webp',
  cubierta: 'media/illustrations/crucero-cubierta.webp',
}

// Adorno de esquina del cartel (cuadro 60 × 60, esquina superior izquierda)
function Esquina({ className }: { className: string }) {
  return (
    <svg className={`cr-cartel__esquina ${className}`} viewBox="0 0 60 60" aria-hidden="true" focusable="false">
      <path d="M4 56V14C4 8.5 8.5 4 14 4h42" />
      <path d="M10 56V20c0-5.5 4.5-10 10-10h36" />
      <path d="M18 26c0-5 3-8 8-8 4 0 6 3 4.5 5.5S25 25 25 22" />
      <circle cx="10" cy="10" r="2.2" />
    </svg>
  )
}

export default function Cruceros() {
  const { labels } = useApp()
  const l = labels.cruceros
  const fuentes: Source[] = l.fuentes
  const vistaPueblo = l.ilustraciones.find((i) => i.id === 'mompox')
  const vinetas = l.ilustraciones.filter((i) => VINETAS[i.id])

  return (
    <div className="page rc-page cr-page">
      {/* 1 · Cartel: el crucero llegando a Mompox */}
      <header className="cr-cartel">
        <Esquina className="is-tl" />
        <Esquina className="is-tr" />
        <Esquina className="is-bl" />
        <Esquina className="is-br" />

        <div className="cr-cartel__texto">
          <p className="cr-cartel__eyebrow">{l.eyebrow}</p>
          <h1 className="cr-cartel__title">{l.title}</h1>
          <span className="cr-cartel__filete" aria-hidden="true" />
          <p className="cr-cartel__tagline">{l.tagline}</p>
        </div>

        <figure className="cr-cartel__escena">
          <img
            src={mediaUrl('media/illustrations/crucero-pueblo.webp')}
            alt={vistaPueblo?.alt ?? ''}
            width={1304}
            height={934}
            loading="eager"
          />
        </figure>

        <dl className="cr-placa" aria-label={l.datosTitle}>
          {l.datos.map((d) => (
            <div key={d.k} className="cr-placa__dato">
              <dt>{d.k}</dt>
              <dd>{d.v}</dd>
            </div>
          ))}
        </dl>
      </header>

      {/* 2 · Mompox como escala: ruta sobre el río */}
      <section className="rc-section cr-ruta" aria-labelledby="cr-stop-title">
        <Reveal className="cr-ruta__copy">
          <h2 id="cr-stop-title" className="cr-titulo">{l.escalaTitle}</h2>
          <p className="rc-section__lead">{l.escalaLead}</p>

          <ol className="cr-rio">
            {l.escala.map((s) => (
              <li key={s.etiqueta} className="cr-boya">
                <span className="cr-boya__marca" aria-hidden="true" />
                <span className="cr-boya__dia">{s.etiqueta}</span>
                <span className="cr-boya__texto">{s.texto}</span>
              </li>
            ))}
          </ol>

          <p className="cr-land">
            {l.tierra}{' '}
            <Link to="/tours" className="cr-land__link">{l.toursLink}</Link>.
          </p>
        </Reveal>

        <div className="cr-bitacora" aria-label={l.ilustracionesTitulo}>
          {vinetas.map((item) => (
            <figure className={`cr-boceto cr-boceto--${item.id}`} key={item.id}>
              <img src={mediaUrl(VINETAS[item.id])} alt={item.alt} loading="lazy" />
              <figcaption>{item.texto}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 3 · Confirmar itinerario: regla de nivel del río + postal */}
      <section className="rc-section cr-confirm" aria-labelledby="cr-confirm-title">
        <h2 id="cr-confirm-title" className="cr-titulo">{l.confirmaTitle}</h2>
        <p className="rc-section__lead">{l.confirma}</p>

        <div className="cr-confirm__grid">
          <aside className="cr-nivel">
            <svg className="cr-nivel__regla" viewBox="0 0 64 220" aria-hidden="true" focusable="false">
              <rect x="14" y="4" width="40" height="212" rx="3" className="cr-nivel__tabla" />
              {Array.from({ length: 11 }, (_, i) => (
                <g key={i}>
                  <line x1="14" x2={i % 2 === 0 ? 30 : 23} y1={14 + i * 19} y2={14 + i * 19} className="cr-nivel__raya" />
                  {i % 2 === 0 && (
                    <text x="34" y={18 + i * 19} className="cr-nivel__num">{10 - i}</text>
                  )}
                </g>
              ))}
              <g className="cr-nivel__agua">
                <path d="M0 150c8-4 16-4 24 0s16 4 24 0 16-4 24 0 16 4 24 0v70H0Z" />
              </g>
            </svg>
            <div className="cr-nivel__texto">
              <h3 className="cr-nivel__title">{l.avisoTitle}</h3>
              <p>{l.aviso}</p>
              <p className="cr-nivel__reporte">
                <strong className="cr-nivel__tag">{l.reporteEtiqueta}</strong> {l.reporte}
              </p>
            </div>
          </aside>

          <figure className="cr-postal">
            <img src={mediaUrl('media/images/amamagdalena-mompox.png')} alt={l.heroAlt} width="2000" height="1125" loading="lazy" />
            <span className="cr-postal__sello">{l.fotoSello}</span>
            <figcaption><strong>{l.fotoTitulo}</strong><span>{l.heroCaption}</span></figcaption>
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
                    {s.label} <Flecha dir="ext" />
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
