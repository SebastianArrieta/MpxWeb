import { useState } from 'react'
import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import Flecha from '../components/Flecha'
import '../styles/como-llegar.css'

/* Cómo llegar — "Rumbo a Mompox"
   Ambientada en el camino: poste con letreros verdes de destino, un mapa
   esquemático con la ruta desde cada ciudad, señales azules para cada medio
   de transporte, un tablero de salidas con las empresas y mojones de
   carretera con los consejos para arrancar. */

type OrigenId = 'cartagena' | 'barranquilla' | 'santa-marta' | 'medellin' | 'bogota'

// Esquema (no a escala) del Caribe colombiano con la isla de Mompox.
const MOMPOX = { x: 362, y: 280 }
const CIUDADES: Record<OrigenId, { x: number; y: number; fuera?: boolean }> = {
  cartagena: { x: 96, y: 122 },
  barranquilla: { x: 250, y: 64 },
  'santa-marta': { x: 372, y: 44 },
  medellin: { x: 46, y: 418, fuera: true },
  bogota: { x: 596, y: 418, fuera: true },
}
const RUTAS: Record<OrigenId, string> = {
  cartagena: 'M96 122 C150 180 205 262 266 300 L318 298 L362 280',
  barranquilla: 'M250 64 C214 120 200 214 266 300 L318 298 L362 280',
  'santa-marta': 'M372 44 C430 110 452 210 362 280',
  medellin: 'M46 418 Q140 268 362 280',
  bogota: 'M596 418 C560 330 470 300 362 280',
}
const AEREAS: OrigenId[] = ['medellin']

function Icono({ id }: { id: string }) {
  // Pictogramas blancos para las señales azules (cuadro de 48 × 48)
  if (id === 'aire')
    return (
      <path d="M24 6c2 0 3 2 3 5v9l15 8v4l-15-4v8l5 4v3l-8-2-8 2v-3l5-4v-8L6 32v-4l15-8v-9c0-3 1-5 3-5Z" />
    )
  return (
    <>
      <path d="M11 8h26a3 3 0 0 1 3 3v24a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V11a3 3 0 0 1 3-3Z" />
      <rect x="12" y="12" width="24" height="11" rx="1.5" fill="var(--cl-azul)" />
      <circle cx="15" cy="30" r="2.4" fill="var(--cl-azul)" />
      <circle cx="33" cy="30" r="2.4" fill="var(--cl-azul)" />
      <rect x="11" y="37" width="6" height="5" rx="1" />
      <rect x="31" y="37" width="6" height="5" rx="1" />
    </>
  )
}

/** Ícono pequeño para cada opción: bus/carro o avión */
function MiniIcono({ tipo }: { tipo: string }) {
  return (
    <svg className="cl-mini" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <Icono id={tipo === 'avion' ? 'aire' : 'carretera'} />
    </svg>
  )
}

export default function ComoLlegar() {
  const { labels } = useApp()
  const l = labels.comoLlegarPagina
  const [origen, setOrigen] = useState<OrigenId>('cartagena')
  const o = l.origenes.find((x) => x.id === origen) ?? l.origenes[0]
  const letreros = l.origenes.slice(0, 4)

  return (
    <div className="page cl-page">
      {/* Cabecera con poste de letreros */}
      <header className="cl-hero">
        <div className="cl-hero__texto">
          <p className="cl-eyebrow">{l.eyebrow}</p>
          <h1 className="cl-hero__title">{l.title}</h1>
          <p className="cl-hero__tagline">{l.tagline}</p>
        </div>
        <div className="cl-poste" aria-hidden="true">
          <div className="cl-poste__tope">{l.senal}</div>
          {letreros.map((x, i) => (
            <div key={x.id} className={`cl-letrero cl-letrero--${i % 2 ? 'der' : 'izq'}`}>
              <span className="cl-letrero__ciudad">{x.nombre}</span>
              <span className="cl-letrero__tiempo">
                <MiniIcono tipo={x.opciones[0].tipo} />
                {x.opciones[0].tiempo}
              </span>
            </div>
          ))}
          <div className="cl-poste__palo" />
        </div>
      </header>

      {/* Mapa de rutas */}
      <section className="cl-mapa" aria-labelledby="cl-mapa-title">
        <Reveal className="cl-mapa__head">
          <p className="cl-eyebrow">{l.mapaEyebrow}</p>
          <h2 id="cl-mapa-title" className="cl-h2">{l.mapaTitle}</h2>
        </Reveal>
        <div className="cl-origenes" role="group" aria-label={l.mapaEyebrow}>
          {l.origenes.map((x) => (
            <button
              key={x.id}
              type="button"
              className={`cl-origen${x.id === origen ? ' is-active' : ''}`}
              aria-pressed={x.id === origen}
              onClick={() => setOrigen(x.id as OrigenId)}
            >
              {x.nombre}
            </button>
          ))}
        </div>

        <div className="cl-mapa__cuerpo">
          <figure className="cl-esquema">
            <svg viewBox="0 0 640 440" role="img" aria-label={`${l.mapaTitle}: ${o.nombre} → Mompox`}>
              <defs>
                <pattern id="cl-agua" width="14" height="14" patternUnits="userSpaceOnUse">
                  <path d="M0 9 q3.5 -3 7 0 t7 0" fill="none" stroke="oklch(62% 0.05 220 / 0.35)" strokeWidth="1" />
                </pattern>
              </defs>
              {/* Mar Caribe */}
              <path className="cl-mar" d="M0 0 H640 V30 C560 40 470 22 400 34 C330 46 300 40 262 52 C220 66 170 82 120 104 C80 122 40 132 0 150 Z" />
              <path d="M0 0 H640 V30 C560 40 470 22 400 34 C330 46 300 40 262 52 C220 66 170 82 120 104 C80 122 40 132 0 150 Z" fill="url(#cl-agua)" />
              <text className="cl-mar__txt" x="470" y="20">{l.mar}</text>

              {/* Río Magdalena con sus dos brazos alrededor de la isla */}
              <g className="cl-rio">
                <path d="M520 440 C500 400 466 372 432 346" />
                <path d="M432 346 C384 332 320 322 300 292 C292 276 290 258 290 242" />
                <path d="M432 346 C424 312 404 284 378 268 C350 252 312 246 290 242" />
                <path d="M290 242 C272 200 250 152 254 112 C256 90 252 74 250 64" />
              </g>
              <text className="cl-rio__txt" x="446" y="368" transform="rotate(40 446 368)">{l.rio}</text>

              {/* Rutas */}
              {(Object.keys(RUTAS) as OrigenId[]).map((id) => (
                <path
                  key={id}
                  d={RUTAS[id]}
                  className={`cl-ruta${AEREAS.includes(id) ? ' cl-ruta--aerea' : ''}${id === origen ? ' is-active' : ''}`}
                />
              ))}

              {/* Cortes: Medellín y Bogotá quedan mucho más lejos de lo que cabe en el esquema */}
              {[
                { x: 122, y: 348, r: -38 },
                { x: 520, y: 350, r: 52 },
              ].map((c) => (
                <g key={c.x} className="cl-corte" transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
                  <rect x="-9" y="-7" width="18" height="14" />
                  <line x1="-5" y1="-8" x2="-1" y2="8" />
                  <line x1="1" y1="-8" x2="5" y2="8" />
                </g>
              ))}

              {/* Puente Yatí–Bodega */}
              <g className="cl-puente">
                <line x1="280" y1="299" x2="312" y2="298" />
                <text x="300" y="326" textAnchor="middle">Yatí–Bodega</text>
              </g>

              {/* Ciudades */}
              <g className="cl-lugar cl-lugar--menor">
                <circle cx="266" cy="300" r="4" />
                <text x="252" y="292" textAnchor="end">Magangué</text>
              </g>
              {(Object.keys(CIUDADES) as OrigenId[]).map((id) => {
                const c = CIUDADES[id]
                const nombre = l.origenes.find((x) => x.id === id)?.nombre ?? id
                return (
                  <g
                    key={id}
                    className={`cl-lugar${id === origen ? ' is-active' : ''}${c.fuera ? ' cl-lugar--fuera' : ''}`}
                    onClick={() => setOrigen(id)}
                  >
                    <circle cx={c.x} cy={c.y} r={id === origen ? 7 : 5} />
                    <text
                      x={c.fuera ? c.x : c.x + 10}
                      y={c.fuera ? c.y - 12 : c.y + 4}
                      textAnchor={c.fuera ? 'middle' : 'start'}
                    >
                      {c.fuera ? `${id === 'medellin' ? '✈ ' : ''}${nombre} · ${l.lejos}` : nombre}
                    </text>
                  </g>
                )
              })}

              {/* Mompox */}
              <g className="cl-destino">
                <circle cx={MOMPOX.x} cy={MOMPOX.y} r="15" className="cl-destino__halo" />
                <circle cx={MOMPOX.x} cy={MOMPOX.y} r="8" />
                <text x={MOMPOX.x + 16} y={MOMPOX.y + 24}>Mompox</text>
              </g>
            </svg>
            <figcaption>{l.mapaNota}</figcaption>
          </figure>

          <div className="cl-salida" aria-live="polite">
            <p className="cl-salida__k">{l.tiempoLabel}</p>
            <ul className="cl-opciones">
              {o.opciones.map((op) => (
                <li key={op.label} className={`cl-opcion cl-opcion--${op.tipo}`}>
                  <span className="cl-opcion__icono">
                    <MiniIcono tipo={op.tipo} />
                    <span className="guia-sr">{l.iconos[op.tipo as keyof typeof l.iconos]}</span>
                  </span>
                  <span className="cl-opcion__label">{op.label}</span>
                  <span className="cl-opcion__tiempo">{op.tiempo}</span>
                </li>
              ))}
            </ul>
            <p className="cl-salida__texto">{o.texto}</p>
            <p className="cl-salida__k">{l.rutaLabel}</p>
            <ol className="cl-paradas">
              {o.ruta.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Medios: señales azules */}
      <section className="cl-medios" aria-labelledby="cl-medios-title">
        <Reveal className="cl-medios__head">
          <p className="cl-eyebrow">{l.mediosEyebrow}</p>
          <h2 id="cl-medios-title" className="cl-h2">{l.mediosTitle}</h2>
        </Reveal>
        <div className="cl-medios__grid">
          {l.medios.map((m, i) => (
            <Reveal key={m.id} delay={i * 0.08} className="cl-medio">
              <svg className="cl-senal" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
                <Icono id={m.id} />
              </svg>
              <h3 className="cl-medio__title">{m.title}</h3>
              <p className="cl-medio__text">{m.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Empresas: tablero de salidas */}
      <section className="cl-tablero" aria-labelledby="cl-tablero-title">
        <div className="cl-tablero__marco">
          <div className="cl-tablero__cabeza">
            <h2 id="cl-tablero-title">{l.empresasTitle}</h2>
            <p>{l.empresasLead}</p>
          </div>
          <ul className="cl-tablero__filas">
            {l.empresas.map((e) => (
              <li key={e.nombre} className="cl-fila">
                <span className="cl-fila__nombre">{e.nombre}</span>
                <span className="cl-fila__tipo">{e.tipo}</span>
                <span className="cl-fila__detalle">{e.detalle}</span>
                <a className="cl-fila__link" href={e.web} target="_blank" rel="noreferrer">
                  {e.webLabel} <Flecha dir="ext" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Consejos: mojones de carretera */}
      <section className="cl-consejos" aria-labelledby="cl-consejos-title">
        <h2 id="cl-consejos-title" className="cl-h2">{l.consejosTitle}</h2>
        <ol className="cl-mojones">
          {l.consejos.map((c, i) => (
            <li key={c} className="cl-mojon-wrap">
              <Reveal delay={i * 0.06} className="cl-mojon">
                <span className="cl-mojon__km" aria-hidden="true">
                  K{i + 1}
                </span>
                <span className="cl-mojon__txt">{c}</span>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <p className="cl-nota">{l.nota}</p>
      <div className="cl-acciones">
        <Link to="/mapa" className="btn btn--primary">
          {l.ctaMapa} <Flecha />
        </Link>
        <Link to="/guia-practica" className="cl-acciones__guia">
          {l.ctaGuia} <Flecha />
        </Link>
      </div>
    </div>
  )
}
