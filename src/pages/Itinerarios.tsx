import { useMemo, useState } from 'react'
import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import placesData from '../../content/places/places.json'
import Flecha from '../components/Flecha'
import '../styles/itinerarios.css'

/* Itinerarios — "Plano del caminante"
   Un plano dibujado del centro histórico donde la ruta se traza sobre la
   ubicación real de cada parada (content/places/places.json). Los nombres y
   descripciones salen de ese mismo archivo, así el texto no se repite entre
   el mapa, Qué ver y los itinerarios. */

type Place = (typeof placesData.items)[number]
const PLACES: Record<string, Place> = Object.fromEntries(placesData.items.map((p) => [p.id, p]))

// Proyección del centro histórico al plano (viewBox 500 × 540)
const W = 500
const H = 540
const LNG0 = -74.4278
const LNG1 = -74.4196
const LAT0 = 9.2446
const LAT1 = 9.2357
const px = (lng: number) => ((lng - LNG0) / (LNG1 - LNG0)) * W
const py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * H
const dentro = (p?: Place) => !!p && p.lat <= LAT0 && p.lat >= LAT1 && p.lng >= LNG0 && p.lng <= LNG1

// Orilla del brazo de Mompox (aprox.), de sur a norte
const ORILLA: [number, number][] = [
  [9.2346, -74.4186],
  [9.2362, -74.4196],
  [9.2380, -74.4206],
  [9.2398, -74.4213],
  [9.2414, -74.4222],
  [9.2430, -74.4240],
  [9.2440, -74.4262],
  [9.2452, -74.4290],
]
const lineaOrilla = (dx: number, dy: number) =>
  ORILLA.map(([la, ln], i) => `${i ? 'L' : 'M'}${(px(ln) + dx).toFixed(1)} ${(py(la) + dy).toFixed(1)}`).join(' ')

type Parada = { lugar: string; nombre?: string; momento: string; nota: string }

export default function Itinerarios() {
  const { labels, lang } = useApp()
  const l = labels.itinerariosPagina
  const [rutaId, setRutaId] = useState(l.rutas[0].id)
  const [activa, setActiva] = useState<number | null>(null)
  const ruta = l.rutas.find((r) => r.id === rutaId) ?? l.rutas[0]

  const nombre = (p: Parada) => p.nombre ?? (PLACES[p.lugar] ? (lang === 'en' ? PLACES[p.lugar].nombre_en : PLACES[p.lugar].nombre_es) : p.lugar)
  const desc = (p: Parada) => (PLACES[p.lugar] ? (lang === 'en' ? PLACES[p.lugar].descripcion_en : PLACES[p.lugar].descripcion_es) : '')

  // Paradas con número (las de todos los días de la ruta, en orden)
  const paradas = useMemo(() => {
    const out: (Parada & { n: number })[] = []
    let n = 0
    ruta.dias.forEach((d) => (('paradas' in d ? d.paradas : []) as Parada[]).forEach((p) => out.push({ ...p, n: ++n })))
    return out
  }, [ruta])

  // Pines únicos en el plano (una parada puede repetirse: Albarrada al inicio y al final)
  const pines = useMemo(() => {
    const m = new Map<string, number[]>()
    paradas.forEach((p) => {
      if (!p.lugar) return
      m.set(p.lugar, [...(m.get(p.lugar) ?? []), p.n])
    })
    return [...m.entries()]
  }, [paradas])

  const camino = paradas
    .map((p) => PLACES[p.lugar])
    .filter(dentro)
    .map((p, i) => `${i ? 'L' : 'M'}${px(p!.lng).toFixed(1)} ${py(p!.lat).toFixed(1)}`)
    .join(' ')
  const fuera = paradas.filter((p) => p.lugar && PLACES[p.lugar] && !dentro(PLACES[p.lugar]))
  const lugarActivo = activa != null ? paradas.find((p) => p.n === activa)?.lugar : undefined

  return (
    <div className="page it-page">
      <header className="it-head">
        <svg className="it-rosa" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <circle cx="50" cy="50" r="44" />
          <circle cx="50" cy="50" r="36" />
          <path d="M50 6 L57 50 L50 94 L43 50 Z" className="it-rosa__n" />
          <path d="M6 50 L50 43 L94 50 L50 57 Z" />
          <text x="50" y="4.5" textAnchor="middle">N</text>
        </svg>
        <div>
          <p className="it-eyebrow">{l.eyebrow}</p>
          <h1 className="it-title">{l.title}</h1>
          <p className="it-tagline">{l.tagline}</p>
        </div>
      </header>

      <div className="it-tabs" role="tablist" aria-label={l.title}>
        {l.rutas.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={r.id === rutaId}
            className={`it-tab${r.id === rutaId ? ' is-active' : ''}`}
            onClick={() => {
              setRutaId(r.id)
              setActiva(null)
            }}
          >
            {r.tab}
          </button>
        ))}
      </div>

      <section className="it-cuerpo" aria-labelledby="it-ruta-title">
        <figure className="it-plano">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${ruta.titulo}: ${paradas.map((p) => nombre(p)).join(', ')}`}>
            <defs>
              <filter id="it-tinta">
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="r" />
                <feDisplacementMap in="SourceGraphic" in2="r" scale="1.6" />
              </filter>
            </defs>
            {/* Río: banda de agua al oriente */}
            <path className="it-agua" d={`${lineaOrilla(0, 0)} L${W + 40} ${py(9.2452)} L${W + 40} ${H + 40} L${px(-74.4186)} ${H + 40} Z`} />
            <path className="it-orilla" d={lineaOrilla(0, 0)} filter="url(#it-tinta)" />
            {/* Calles paralelas a la orilla (Albarrada, Real del Medio, de Atrás) */}
            {[-14, -62, -112].map((d) => (
              <path key={d} className="it-calle" d={lineaOrilla(d, d * 0.35)} />
            ))}
            <text className="it-rio" x={px(-74.4206)} y={py(9.2375)} transform={`rotate(-62 ${px(-74.4206)} ${py(9.2375)})`}>
              {l.planoRio}
            </text>

            {/* Camino */}
            <path key={rutaId} className="it-camino" d={camino} />

            {/* Pines */}
            {pines.map(([id, ns]) => {
              const p = PLACES[id]
              if (!dentro(p)) return null
              const on = lugarActivo === id
              return (
                <g
                  key={id}
                  className={`it-pin${on ? ' is-active' : ''}`}
                  transform={`translate(${px(p.lng).toFixed(1)} ${py(p.lat).toFixed(1)})`}
                  onMouseEnter={() => setActiva(ns[0])}
                  onMouseLeave={() => setActiva(null)}
                >
                  <circle r={ns.length > 1 ? 14 : 11} />
                  <text y="4.5" textAnchor="middle">{ns.join('·')}</text>
                </g>
              )
            })}

            {/* Paradas fuera del plano (Ciénaga de Pijiño, río abajo) */}
            {fuera.map((p) => (
              <g key={p.n} className={`it-fuera${activa === p.n ? ' is-active' : ''}`} transform={`translate(${px(-74.4262)} 28)`}>
                <path d="M0 -18 L10 -4 H4 V10 H-4 V-4 H-10 Z" />
                <text x="16" y="2">{`${p.n} · ${nombre(p)} (${l.fueraPlano})`}</text>
              </g>
            ))}

            {/* Escala */}
            <g className="it-escala" transform={`translate(24 ${H - 24})`}>
              <line x1="0" y1="0" x2={(0.0009 / (LAT0 - LAT1)) * H} y2="0" />
              <line x1="0" y1="-5" x2="0" y2="5" />
              <line x1={(0.0009 / (LAT0 - LAT1)) * H} y1="-5" x2={(0.0009 / (LAT0 - LAT1)) * H} y2="5" />
              <text x="0" y="-9">{l.planoEscala}</text>
            </g>
          </svg>
          <figcaption>{l.planoNota}</figcaption>
        </figure>

        <div className="it-ruta">
          <h2 id="it-ruta-title" className="it-ruta__title">{ruta.titulo}</h2>
          <p className="it-ruta__resumen">{ruta.resumen}</p>

          {ruta.dias.map((d, di) => (
            <div key={di} className="it-dia">
              {'titulo' in d && d.titulo && <h3 className="it-dia__title">{d.titulo}</h3>}
              {'ref' in d && d.ref ? (
                <p className="it-dia__ref">
                  {d.texto}{' '}
                  <button type="button" className="it-link" onClick={() => setRutaId(d.ref as string)}>
                    {l.verRuta} <Flecha />
                  </button>
                </p>
              ) : (
                <ol className="it-paradas">
                  {('paradas' in d ? (d.paradas as Parada[]) : []).map((p, i, arr) => {
                    const n = paradas.find((x) => x.lugar === p.lugar && x.momento === p.momento && x.nota === p.nota)?.n
                    const nuevoMomento = i === 0 || arr[i - 1].momento !== p.momento
                    return (
                      <li
                        key={`${p.lugar}-${i}`}
                        className={`it-parada${activa === n ? ' is-active' : ''}${!p.lugar ? ' it-parada--libre' : ''}`}
                        onMouseEnter={() => n && setActiva(n)}
                        onMouseLeave={() => setActiva(null)}
                        onFocus={() => n && setActiva(n)}
                        tabIndex={0}
                      >
                        {nuevoMomento && (
                          <span className="it-momento">{l.momentos[p.momento as keyof typeof l.momentos]}</span>
                        )}
                        <span className="it-parada__n" aria-hidden="true">{p.lugar ? n : '·'}</span>
                        <span className="it-parada__nombre">{nombre(p)}</span>
                        {(p.nota || desc(p)) && <span className="it-parada__nota">{p.nota || desc(p)}</span>}
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>
          ))}
        </div>
      </section>

      <Reveal>
        <aside className="it-fiestas">
          <div>
            <h2 className="it-fiestas__title">{l.fiestasTitle}</h2>
            <p>{l.fiestasText}</p>
          </div>
          <div className="it-fiestas__links">
            {l.fiestasLinks.map((f) => (
              <Link key={f.to} to={f.to} className="it-fiestas__link">
                {f.label} <Flecha />
              </Link>
            ))}
          </div>
        </aside>
      </Reveal>

      <Link to="/mapa" className="btn btn--primary it-cta">
        {l.ctaMapa} <Flecha />
      </Link>
    </div>
  )
}
