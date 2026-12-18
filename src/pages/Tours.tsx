import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import { mediaUrl } from '../helpers/mediaUrl'
import Flecha from '../components/Flecha'
import '../styles/tours.css'

/* Tours — "El tablón del pueblo"
   Como la entrada de una oficina de guías: una pizarra de tiza con las
   salidas de la tarde (Valerosa Tours), un tablero de corcho con los
   recorridos presenciales clavados con chinches y una cartelera con los
   tours virtuales para ver desde casa. */

// Dibujos de línea para las notas presenciales (cuadro 48 × 48)
const ICONOS = [
  // a pie
  'M26 8a4 4 0 1 0 .01 0Z M24 16l-6 10 6 3-2 13 M24 16l6 8 6 2 M24 29l6 13 M18 26l-4 6',
  // filigrana: arete
  'M24 6v6 M24 12c-8 0-12 8-12 14a12 12 0 0 0 24 0c0-6-4-14-12-14Z M24 18c-4 2-6 6-6 9a6 6 0 0 0 12 0c0-3-2-7-6-9Z M24 24v6',
  // bicicleta
  'M12 32a7 7 0 1 0 .01 0Z M36 32a7 7 0 1 0 .01 0Z M12 39l9-15h11l4 15 M21 24l-3-6h-5 M32 24l-2-7h6 M21 24l7 15',
]

export default function Tours() {
  const { labels } = useApp()
  const l = labels.tours
  const juan = labels.authors.find((author) => author.id === 'juan') ?? labels.authors[0]
  const v = l.valerosa
  // Salidas en orden de hora ("3:00 PM" antes que "4:30 PM")
  const minutos = (h: string) => {
    const m = h.match(/(\d+):(\d+)\s*(AM|PM)?/i)
    if (!m) return 0
    const hh = (Number(m[1]) % 12) + (m[3]?.toUpperCase() === 'PM' ? 12 : 0)
    return hh * 60 + Number(m[2])
  }
  const salidas = [...v.items].sort((a, b) => minutos(a.departure) - minutos(b.departure))

  return (
    <div className="page tb-page">
      {/* Cabecera + pizarra */}
      <header className="tb-hero">
        <div className="tb-hero__texto">
          <p className="tb-eyebrow">{l.eyebrow}</p>
          <h1 className="tb-hero__title">{l.title}</h1>
          <p className="tb-hero__tagline">{l.tagline}</p>
        </div>

        <section className="tb-pizarra" aria-labelledby="tb-pizarra-title">
          <div className="tb-pizarra__tabla">
            <p className="tb-pizarra__marca">{v.title}</p>
            <h2 id="tb-pizarra-title" className="tb-pizarra__title">{l.pizarraTitle}</h2>
            <ul className="tb-pizarra__salidas">
              {salidas.map((t) => (
                <li key={t.title}>
                  <span className="tb-pizarra__hora">{t.departure}</span>
                  <span className="tb-pizarra__tour">{t.title}</span>
                </li>
              ))}
            </ul>
            <p className="tb-pizarra__nota">{l.pizarraNota}</p>
            <div className="tb-pizarra__contacto">
              <span>
                <span className="tb-pizarra__k">{v.contactLabel}:</span> {v.phone}
              </span>
              <a href={v.instagram} target="_blank" rel="noreferrer">
                {v.instagramLabel} <Flecha dir="ext" />
              </a>
            </div>
            {/* garabatos de tiza */}
            <svg className="tb-pizarra__garabato" viewBox="0 0 120 40" aria-hidden="true" focusable="false">
              <path d="M4 30c10-8 18-8 26 0s16 8 26 0 18-8 26 0 16 8 26 0" />
              <path d="M96 10l6-6 6 6M102 4v16" />
            </svg>
            <span className="tb-pizarra__tiza" aria-hidden="true" />
          </div>
          <p className="tb-pizarra__recomendado">★ {v.recommended}</p>
        </section>
      </header>

      {/* Muelle: el planchón de Valerosa */}
      <figure className="tb-muelle">
        <img
          className="tb-muelle__grande"
          src={mediaUrl('media/illustrations/planchon-muelle.webp')}
          alt={l.muelleLabel}
          width={1705}
          height={520}
          loading="lazy"
        />
      </figure>

      {/* Presenciales: tablero de corcho */}
      <section className="tb-corcho-wrap" aria-labelledby="tb-presenciales-title">
        <Reveal className="tb-seccion-head">
          <h2 id="tb-presenciales-title" className="tb-h2">{l.presenciales}</h2>
          <p>{l.presencialesLead}</p>
        </Reveal>
        <div className="tb-corcho">
          {l.presencialesList.map((t, i) => (
            <Reveal key={t.title} delay={i * 0.08} className="tb-nota-wrap">
              <article className={`tb-nota tb-nota--${i % 3}`}>
                <span className="tb-chinche" aria-hidden="true" />
                <svg className="tb-nota__icono" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
                  <path d={ICONOS[i % ICONOS.length]} />
                </svg>
                <h3 className="tb-nota__title">{t.title}</h3>
                <p className="tb-nota__meta">{t.meta}</p>
                <p className="tb-nota__txt">{t.detalle}</p>
                <a className="tb-nota__cta" href={juan.instagramUrl} target="_blank" rel="noreferrer">
                  {l.consulta} <Flecha dir="ext" />
                </a>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Virtuales: cartelera */}
      <section className="tb-cartelera" aria-labelledby="tb-virtuales-title">
        <Reveal className="tb-seccion-head tb-seccion-head--claro">
          <h2 id="tb-virtuales-title" className="tb-h2">{l.virtuales}</h2>
          <p>{l.virtualesLead}</p>
        </Reveal>
        <ol className="tb-funciones">
          {l.virtualesList.map((t, i) => (
            <li key={t.title} className="tb-funcion">
              <span className="tb-funcion__n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="tb-funcion__play" aria-hidden="true">▶</span>
              <span className="tb-funcion__copy">
                <strong>{t.title}</strong>
                <span className="tb-funcion__meta">{t.meta}</span>
                <span className="tb-funcion__txt">{t.detalle}</span>
              </span>
              <a className="tb-funcion__cta" href={juan.instagramUrl} target="_blank" rel="noreferrer">
                {l.consulta} <Flecha dir="ext" />
              </a>
            </li>
          ))}
        </ol>
      </section>

      {/* Servicios */}
      <section className="tb-servicios" aria-labelledby="tb-servicios-title">
        <h2 id="tb-servicios-title">{l.serviciosTitle}</h2>
        <ul>
          {l.servicios.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="tb-servicios__links">
          <Link to="/mapa">{labels.mapa.title} <Flecha /></Link>
          <Link to="/como-llegar">{labels.comoLlegarPagina.title} <Flecha /></Link>
        </p>
      </section>
    </div>
  )
}
