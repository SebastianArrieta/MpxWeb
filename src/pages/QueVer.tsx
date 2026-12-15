import { useEffect, useMemo, useState } from 'react'
import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import { mediaUrl } from '../helpers/mediaUrl'
import placesData from '../../content/places/places.json'

/* Qué ver — "Álbum de Mompox"
   Una lámina coleccionable por lugar. Al frente, la foto (o un grabado si aún
   no hay foto) y el nombre; al voltearla, historia, dato curioso, tiempo de
   visita y enlace al mapa. El visitante marca las que ya visitó y su álbum se
   guarda en el navegador. Nombres y ubicación salen de places.json. */

type Place = (typeof placesData.items)[number]
const PLACES: Record<string, Place> = Object.fromEntries(placesData.items.map((p) => [p.id, p]))
const ALBUM_KEY = 'mpx-album'
type Cat = 'templos' | 'memoria' | 'rio' | 'oficios'

// Grabados de línea para láminas sin foto (cuadro 100 × 100)
function Grabado({ cat, lugar }: { cat: Cat; lugar: string }) {
  if (lugar === 'cementerio')
    return (
      <g>
        <path d="M30 82V46a20 20 0 0 1 40 0v36Z" />
        <path d="M50 30v26M42 40h16" />
        <path d="M14 82h72M20 88h60" />
        <path d="M18 82v-18a8 8 0 0 1 16 0v18M66 82v-18a8 8 0 0 1 16 0v18" />
      </g>
    )
  if (lugar === 'capilla-cementerio')
    // capilla pequeña con espadaña entre bóvedas
    return (
      <g>
        <path d="M34 86V54l16-12 16 12v32Z" />
        <path d="M44 42V30h12v12" />
        <path d="M50 22v8M46 25h8" />
        <path d="M45 86V74a5 5 0 0 1 10 0v12" />
        <path d="M10 86V60h18v26M72 86V60h18v26" />
        <path d="M10 70h18M10 78h18M72 70h18M72 78h18" />
        <path d="M6 88h88" />
      </g>
    )
  if (lugar === 'estatua-bolivar')
    // figura de pie sobre pedestal
    return (
      <g>
        <circle cx="50" cy="20" r="6" />
        <path d="M43 30h14l3 22H40Z" />
        <path d="M43 32l-7 14M57 32l6 10 6-6" />
        <path d="M44 52v12M56 52v12" />
        <path d="M34 64h32v8H34ZM30 72h40v14H30Z" />
        <path d="M38 79h24" />
        <path d="M20 88h60" />
      </g>
    )
  if (lugar === 'cruz-libertad')
    // cruz sobre base escalonada
    return (
      <g>
        <path d="M45 14h10v18h16v10H55v30H45V42H29V32h16Z" />
        <path d="M36 72h28v6H36ZM30 78h40v6H30Z" />
        <path d="M18 88h64" />
      </g>
    )
  if (lugar === 'portales-marquesa')
    // arcada de portales
    return (
      <g>
        <path d="M8 34h84v6H8Z" />
        <path d="M12 40v46M88 40v46" />
        <path d="M12 86V58a10 10 0 0 1 20 0v28M32 86V58a10 10 0 0 1 20 0v28M52 86V58a10 10 0 0 1 20 0v28M72 86V58a8 8 0 0 1 16 0" />
        <path d="M14 26l36-12 36 12" />
        <path d="M4 88h92" />
      </g>
    )
  if (lugar === 'piedra-bolivar')
    return (
      <g>
        <path d="M24 84l6-46h40l6 46Z" />
        <path d="M36 52h28M36 60h28M36 68h20" />
        <path d="M16 84h68M12 90h76" />
        <path d="M44 38c0-10 12-10 12 0" />
      </g>
    )
  if (cat === 'memoria')
    return (
      <g>
        <path d="M14 88V44h72v44Z" />
        <path d="M10 44l40-22 40 22" />
        <path d="M24 88V58h14v30M62 58h14v14H62Z" />
        <path d="M44 66h12M44 72h12" />
      </g>
    )
  if (lugar === 'san-agustin')
    // cúpula y linterna
    return (
      <g>
        <path d="M20 88V52h60v36Z" />
        <path d="M30 52a20 20 0 0 1 40 0" />
        <path d="M46 32h8v6h-8Z M50 22v10M45 26h10" />
        <path d="M44 88V72a6 6 0 0 1 12 0v16" />
        <path d="M28 62h8v8h-8ZM64 62h8v8h-8Z" />
        <path d="M12 88h76" />
      </g>
    )
  if (lugar === 'san-francisco')
    // espadaña con campanas
    return (
      <g>
        <path d="M16 88V54l30-16 30 16v34Z" />
        <path d="M60 46V20h22v26" />
        <path d="M66 34a5 5 0 0 1 10 0v6H66Z" />
        <path d="M71 14v6M67 17h8" />
        <path d="M38 88V72a8 8 0 0 1 16 0v16" />
        <path d="M10 88h80" />
      </g>
    )
  if (lugar === 'santo-domingo')
    // torre lateral con remate
    return (
      <g>
        <path d="M14 88V56l24-14 24 14v32Z" />
        <path d="M62 88V34h20v54" />
        <path d="M62 34l10-14 10 14" />
        <path d="M68 46h8v10h-8Z" />
        <path d="M32 88V72a6 6 0 0 1 12 0v16" />
        <path d="M38 42V28M32 34h12" />
        <path d="M8 88h84" />
      </g>
    )
  // templos
  return (
    <g>
      <path d="M22 88V50l28-18 28 18v38Z" />
      <path d="M44 88V70a6 6 0 0 1 12 0v18" />
      <path d="M50 32V14M43 21h14" />
      <circle cx="50" cy="54" r="6" />
      <path d="M14 88h72" />
    </g>
  )
}

export default function QueVer() {
  const { labels, lang } = useApp()
  const l = labels.queVer
  const [filtro, setFiltro] = useState<'todos' | Cat>('todos')
  const [volteadas, setVolteadas] = useState<string[]>([])
  const [visitadas, setVisitadas] = useState<string[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ALBUM_KEY)
      if (raw) setVisitadas(JSON.parse(raw))
    } catch {
      /* sin almacenamiento: el álbum funciona igual, solo no se recuerda */
    }
  }, [])

  const guardar = (next: string[]) => {
    setVisitadas(next)
    try {
      localStorage.setItem(ALBUM_KEY, JSON.stringify(next))
    } catch {
      /* ignorar */
    }
  }

  const laminas = l.laminas
  const total = laminas.length
  const n = laminas.filter((x) => visitadas.includes(x.lugar)).length
  const visibles = useMemo(() => laminas.filter((x) => filtro === 'todos' || x.cat === filtro), [laminas, filtro])
  const conteo = (c: string) => (c === 'todos' ? total : laminas.filter((x) => x.cat === c).length)
  const nombre = (id: string) => (PLACES[id] ? (lang === 'en' ? PLACES[id].nombre_en : PLACES[id].nombre_es) : id)
  const toggleVolteo = (id: string) =>
    setVolteadas((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))
  const toggleVisita = (id: string) =>
    guardar(visitadas.includes(id) ? visitadas.filter((x) => x !== id) : [...visitadas, id])

  return (
    <div className="page album-page">
      {/* Tapa del álbum */}
      <header className="album-tapa">
        <div className="album-tapa__texto">
          <p className="album-eyebrow">{l.eyebrow}</p>
          <h1 className="album-tapa__title">{l.title}</h1>
          <p className="album-tapa__tagline">{l.tagline}</p>
        </div>
        <div className="album-progreso" aria-live="polite">
          <div className="album-progreso__cifra">
            <strong>{n}</strong>
            <span>/{total}</span>
          </div>
          <div className="album-progreso__barra" aria-hidden="true">
            <span style={{ width: `${(n / total) * 100}%` }} />
          </div>
          <p className="album-progreso__txt">
            {n === total ? l.completo : l.progreso.replace('{n}', String(n)).replace('{total}', String(total))}
          </p>
          <p className="album-progreso__nota">{l.guardado}</p>
          {n > 0 && (
            <button type="button" className="album-progreso__reset" onClick={() => guardar([])}>
              {l.reiniciar}
            </button>
          )}
        </div>
      </header>

      {/* Filtros */}
      <div className="album-filtros" role="group" aria-label={l.title}>
        {(Object.keys(l.filtros) as ('todos' | Cat)[]).map((c) => (
          <button
            key={c}
            type="button"
            className={`album-filtro album-filtro--${c}${filtro === c ? ' is-active' : ''}`}
            aria-pressed={filtro === c}
            onClick={() => setFiltro(c)}
          >
            {l.filtros[c]} <span className="album-filtro__n">{conteo(c)}</span>
          </button>
        ))}
      </div>

      {/* Láminas */}
      <ul className="album-grid">
        {visibles.map((x) => {
          const num = String(laminas.indexOf(x) + 1).padStart(2, '0')
          const vuelta = volteadas.includes(x.lugar)
          const visitada = visitadas.includes(x.lugar)
          const foto = 'foto' in x ? (x as { foto?: string }).foto : undefined
          const ilus = 'ilus' in x ? (x as { ilus?: string }).ilus : undefined
          const momento = 'momento' in x ? (x as { momento?: string }).momento : undefined
          return (
            <li key={x.lugar} className={`lamina lamina--${x.cat}${vuelta ? ' is-vuelta' : ''}${visitada ? ' is-visitada' : ''}`}>
              <div className="lamina__giro">
                {/* Frente */}
                <div className="lamina__cara lamina__frente" aria-hidden={vuelta}>
                  <div className="lamina__media">
                    {foto ? (
                      <img src={mediaUrl(foto)} alt="" loading="lazy" decoding="async" />
                    ) : ilus ? (
                      <img className="lamina__ilus" src={mediaUrl(ilus)} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <svg className="lamina__grabado" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                        <Grabado cat={x.cat as Cat} lugar={x.lugar} />
                      </svg>
                    )}
                    <span className="lamina__num">
                      {l.laminaLabel} {num}
                    </span>
                    {visitada && <span className="lamina__sello">✓ {l.marcada}</span>}
                  </div>
                  <div className="lamina__pie">
                    <span className="lamina__cat">{l.filtros[x.cat as Cat]}</span>
                    <h2 className="lamina__nombre">{nombre(x.lugar)}</h2>
                    <button type="button" className="lamina__voltear" tabIndex={vuelta ? -1 : 0} onClick={() => toggleVolteo(x.lugar)}>
                      {l.voltear} <span aria-hidden="true">↻</span>
                    </button>
                  </div>
                </div>

                {/* Reverso */}
                <div className="lamina__cara lamina__reverso" aria-hidden={!vuelta}>
                  <p className="lamina__rev-num">
                    {l.laminaLabel} {num} · {nombre(x.lugar)}
                  </p>
                  <h3 className="lamina__k">{l.historiaLabel}</h3>
                  <p className="lamina__txt">{x.historia}</p>
                  <h3 className="lamina__k">{l.datoLabel}</h3>
                  <p className="lamina__txt lamina__dato">{x.dato}</p>
                  <dl className="lamina__datos">
                    <div>
                      <dt>{l.visitaLabel}</dt>
                      <dd>{x.visita}</dd>
                    </div>
                    {momento && (
                      <div>
                        <dt>{l.momentoLabel}</dt>
                        <dd>{momento}</dd>
                      </div>
                    )}
                  </dl>
                  <div className="lamina__acciones">
                    <button
                      type="button"
                      className={`lamina__marcar${visitada ? ' is-on' : ''}`}
                      aria-pressed={visitada}
                      tabIndex={vuelta ? 0 : -1}
                      onClick={() => toggleVisita(x.lugar)}
                    >
                      {visitada ? `✓ ${l.marcada}` : l.marcar}
                    </button>
                    <Link to={`/mapa?lugar=${'mapa' in x ? (x as { mapa?: string }).mapa : x.lugar}`} className="lamina__mapa" tabIndex={vuelta ? 0 : -1}>
                      {l.verMapa} →
                    </Link>
                  </div>
                  <button type="button" className="lamina__voltear lamina__voltear--rev" tabIndex={vuelta ? 0 : -1} onClick={() => toggleVolteo(x.lugar)}>
                    {l.volver} <span aria-hidden="true">↺</span>
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <section className="album-fuentes" aria-labelledby="album-fuentes-title">
        <h2 id="album-fuentes-title">{l.fuentesTitle}</h2>
        <ul>
          {l.fuentes.map((f) => (
            <li key={f.url}>
              <a href={f.url} target="_blank" rel="noreferrer">
                {f.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
