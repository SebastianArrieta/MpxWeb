import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import placesData from '../../content/places/places.json'
import Flecha from '../components/Flecha'
import '../styles/carreras.css'
import '../styles/carreras-noche.css'

/* Carreras — "Mompox corre de noche".
   Mompox 10K (2021, 2022) y Mompox 15K (2024, 2026). Página de archivo: todo
   dato sale de las fuentes enlazadas en content/es y content/en labels.json
   (sección "carreras"). El "+" del dorsal es la cruz de la bandera de Mompox,
   como en la marca del organizador. El esquema de ruta ubica los lugares que
   menciona el organizador sobre sus coordenadas reales (places.json); no es
   el trazado oficial. */

type Source = { id: string; grupo: string; label: string; url: string }
type Place = (typeof placesData.items)[number]
const PLACES: Record<string, Place> = Object.fromEntries(placesData.items.map((p) => [p.id, p]))

// Proyección del esquema (viewBox 420 × 460)
const W = 420
const H = 460
const LNG0 = -74.4290
const LNG1 = -74.4140
const LAT0 = 9.2452
const LAT1 = 9.2300
const px = (lng: number) => 30 + ((lng - LNG0) / (LNG1 - LNG0)) * (W - 60)
const py = (lat: number) => 30 + ((LAT0 - lat) / (LAT0 - LAT1)) * (H - 60)

// Orilla del brazo de Mompox (aprox.), de sur a norte
const ORILLA: [number, number][] = [
  [9.2296, -74.4147],
  [9.2322, -74.4158],
  [9.2346, -74.4180],
  [9.2362, -74.4194],
  [9.2380, -74.4205],
  [9.2398, -74.4212],
  [9.2414, -74.4221],
  [9.2430, -74.4239],
  [9.2440, -74.4261],
  [9.2456, -74.4292],
]
const orilla = (dx: number, puntos: [number, number][] = ORILLA) =>
  puntos.map(([la, ln], i) => `${i ? 'L' : 'M'}${(px(ln) + dx).toFixed(1)} ${py(la).toFixed(1)}`).join(' ')

// Ajuste vertical de etiquetas que quedan muy juntas
const ETIQUETA_DY: Record<string, number> = { 'san-agustin': 10, 'santo-domingo': -6 }

// Bandera de Mompox: rojo con cruz blanca
function Cruz({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 30 20" aria-hidden="true" focusable="false">
      <rect width="30" height="20" fill="#da121a" />
      <path d="M13 4h4v12h-4zM9 8h12v4H9z" fill="#fff" />
    </svg>
  )
}

export default function Carreras() {
  const { labels } = useApp()
  const l = labels.carreras
  const fuentes: Source[] = l.fuentes
  const grupos = Object.entries(l.fuentesGrupos as Record<string, string>)

  const puntos = l.rutaPuntos
    .map((p) => ({ ...p, place: PLACES[p.lugar] }))
    .filter((p) => p.place)
    .map((p) => ({ ...p, x: px(p.place.lng), y: py(p.place.lat) }))
  // Lazo suave que une los puntos en el orden del organizador
  // Curva cerrada que pasa por cada punto (Catmull-Rom → Bézier)
  const lazo = (() => {
    const n = puntos.length
    if (n < 3) return ''
    const P = (i: number) => puntos[((i % n) + n) % n]
    const f = (v: number) => v.toFixed(1)
    let d = `M${f(P(0).x)} ${f(P(0).y)}`
    for (let i = 0; i < n; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2)
      const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6
      const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6
      d += ` C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2.x)} ${f(p2.y)}`
    }
    return d + ' Z'
  })()

  const card15 = l.cards.find((c) => c.id === '15k')
  const card10 = l.cards.find((c) => c.id === '10k')

  return (
    <div className="page rc-page mk-page">
      {/* 1 · Cabecera nocturna con dos dorsales */}
      <header className="mk-hero">
        <div className="mk-hero__cielo" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="mk-hero__luz" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 70}%`, animationDelay: `${(i % 5) * -0.9}s` }} />
          ))}
        </div>

        <div className="mk-hero__copy">
          <p className="mk-eyebrow">{l.eyebrow}</p>
          <h1 className="mk-hero__title">{l.title}</h1>
          <p className="mk-hero__tagline">{l.tagline}</p>
          <p className="mk-years">
            <span className="mk-years__label">{l.yearsLabel}</span>
            {l.years.map((year) => (
              <span key={year} className="mk-years__year">{year}</span>
            ))}
          </p>
        </div>

        <div className="mk-dorsales" aria-hidden="true">
          <div className="mk-dorsal mk-dorsal--10">
            <span className="mk-dorsal__alfiler is-tl" /><span className="mk-dorsal__alfiler is-tr" />
            <span className="mk-dorsal__alfiler is-bl" /><span className="mk-dorsal__alfiler is-br" />
            <p className="mk-dorsal__marca">Mompox · {l.dorsalArchivo}</p>
            <p className="mk-dorsal__num">10K</p>
            <p className="mk-dorsal__pie">{l.dorsal10}</p>
            <span className="mk-dorsal__sello">2021</span>
          </div>
          <div className="mk-dorsal mk-dorsal--15">
            <span className="mk-dorsal__alfiler is-tl" /><span className="mk-dorsal__alfiler is-tr" />
            <span className="mk-dorsal__alfiler is-bl" /><span className="mk-dorsal__alfiler is-br" />
            <p className="mk-dorsal__marca"><Cruz className="mk-dorsal__cruz" /> Mompox</p>
            <p className="mk-dorsal__num"><span className="mk-dorsal__mas">+</span>15K</p>
            <p className="mk-dorsal__pie">{l.dorsal15}</p>
            <span className="mk-dorsal__chip" />
          </div>
        </div>
      </header>

      {/* 2 · Las dos carreras */}
      <section className="rc-section mk-dos" aria-labelledby="rc-races-title">
        <h2 id="rc-races-title" className="mk-titulo">{l.carrerasTitle}</h2>
        <p className="rc-section__lead">{l.carrerasLead}</p>
        <div className="mk-dos__grid">
          {card15 && (
            <Reveal>
              <article className="mk-ficha mk-ficha--15">
                <header className="mk-ficha__head">
                  <span className="mk-ficha__valor" aria-hidden="true">{card15.valor}</span>
                  <div>
                    <p className="mk-ficha__estado">{card15.estado}</p>
                    <h3 className="mk-ficha__title">{card15.title}</h3>
                  </div>
                </header>
                <p className="mk-ficha__intro">{card15.intro}</p>
                <dl className="mk-datos">
                  {card15.datos.map((d) => (
                    <div key={d.k}><dt>{d.k}</dt><dd>{d.v}</dd></div>
                  ))}
                </dl>
              </article>
            </Reveal>
          )}
          {card10 && (
            <Reveal delay={0.1}>
              <article className="mk-ficha mk-ficha--10">
                <header className="mk-ficha__head">
                  <span className="mk-ficha__valor" aria-hidden="true">{card10.valor}</span>
                  <div>
                    <p className="mk-ficha__estado">{card10.estado}</p>
                    <h3 className="mk-ficha__title">{card10.title}</h3>
                  </div>
                </header>
                <p className="mk-ficha__intro">{card10.intro}</p>
                <dl className="mk-datos">
                  {card10.datos.map((d) => (
                    <div key={d.k}><dt>{d.k}</dt><dd>{d.v}</dd></div>
                  ))}
                </dl>
                <div className="mk-tramo">
                  <p className="mk-tramo__title">{l.ruta10Title}</p>
                  <ol className="mk-tramo__lista">
                    {l.ruta10.map((p, i) => (
                      <li key={p} className={i === 3 ? 'is-giro' : undefined}>
                        <span className="mk-tramo__punto" aria-hidden="true" />
                        <span className="mk-tramo__nombre">{p}</span>
                        {i === 3 && <span className="mk-tramo__giro">↺ {l.ruta10Giro}</span>}
                      </li>
                    ))}
                  </ol>
                </div>
              </article>
            </Reveal>
          )}
        </div>
      </section>

      {/* 3 · La noche de 2026: programa + esquema de ruta */}
      <section className="mk-noche" aria-labelledby="mk-noche-title">
        <div className="mk-noche__head">
          <p className="mk-eyebrow">{l.nocheEyebrow}</p>
          <h2 id="mk-noche-title" className="mk-titulo mk-titulo--claro">{l.nocheTitle}</h2>
          <p className="mk-noche__lead">{l.nocheLead}</p>
        </div>

        <div className="mk-noche__grid">
          <div className="mk-programa">
            <h3 className="mk-programa__title">{l.programaTitle}</h3>
            <ol className="mk-programa__lista">
              {l.programa.map((p) => (
                <li key={p.hora}>
                  <span className="mk-reloj">{p.hora}<small>{l.programaPm}</small></span>
                  <span className="mk-programa__texto">{p.texto}</span>
                </li>
              ))}
            </ol>
            <p className="mk-programa__nota">{l.limites}</p>
            <p className="mk-premio">
              <strong>{l.premioValor}</strong> {l.premioTexto}
            </p>
          </div>

          <figure className="mk-ruta">
            <figcaption className="mk-ruta__title">{l.rutaTitle}</figcaption>
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${l.rutaTitle}: ${puntos.map((p) => p.nombre).join(', ')}`}>
              <path d={orilla(26)} className="mk-ruta__rio" />
              <path d={orilla(0)} className="mk-ruta__orilla" />
              <path id="mk-rio-guia" d={orilla(30, [...ORILLA].reverse())} fill="none" />
              <text className="mk-ruta__rio-label">
                <textPath href="#mk-rio-guia" startOffset="76%" textAnchor="middle">{l.rioLabel}</textPath>
              </text>
              <path d={lazo} className="mk-ruta__brillo" />
              <path d={lazo} className="mk-ruta__lazo" />
              {puntos.map((p, i) => (
                <g key={p.lugar} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`} className={i === 0 ? 'mk-ruta__pin is-salida' : 'mk-ruta__pin'}>
                  <circle r={i === 0 ? 9 : 6} />
                  <text x={i === 0 ? -14 : 11} y={4 + (ETIQUETA_DY[p.lugar] ?? 0)} textAnchor={i === 0 ? 'end' : 'start'}>{p.nombre}</text>
                  {i === 0 && <text x={-14} y={19} textAnchor="end" className="mk-ruta__sub">{l.rutaSalida}</text>}
                </g>
              ))}
              <text x={34} y={H - 34} className="mk-ruta__vueltas">{l.rutaVueltas}</text>
            </svg>
            <p className="mk-ruta__nota">{l.rutaNota}</p>
          </figure>
        </div>
      </section>

      {/* 4 · Historial: pista con los años */}
      <section className="rc-section mk-pista-wrap" aria-labelledby="rc-timeline-title">
        <h2 id="rc-timeline-title" className="mk-titulo">{l.lineaTitle}</h2>
        <ol className="mk-pista">
          {l.linea.map((step, index) => (
            <li key={step.year} className={`mk-pista__vuelta ${step.title.includes('15K') ? 'is-15' : 'is-10'}`}>
              <Reveal delay={index * 0.06}>
                <span className="mk-pista__year">{step.year}</span>
                <p className="mk-pista__cifra"><strong>{step.cifra}</strong> {step.cifraTexto}</p>
                <h3 className="mk-pista__title">{step.title}</h3>
                <p className="mk-pista__fecha">{step.fecha}</p>
                <p className="mk-pista__texto">{step.texto}</p>
              </Reveal>
            </li>
          ))}
        </ol>
        <p className="mk-pista__nota">{l.statsNota}</p>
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
          <details className="rc-sources__details">
            <summary className="btn btn--ghost rc-sources__toggle">{l.fuentesBoton}</summary>
            <div className="rc-sources__panel">
              {grupos.map(([grupo, titulo]) => (
                <section key={grupo} className="rc-sources__group" aria-labelledby={`rc-sources-${grupo}`}>
                  <h3 id={`rc-sources-${grupo}`} className="rc-sources__group-title">{titulo}</h3>
                  <ul className="rc-sources__list">
                    {fuentes
                      .filter((s) => s.grupo === grupo)
                      .map((s) => (
                        <li key={s.id}>
                          <a href={s.url} target="_blank" rel="noreferrer">
                            {s.label} <Flecha dir="ext" />
                          </a>
                        </li>
                      ))}
                  </ul>
                </section>
              ))}
            </div>
          </details>
        </div>
      </section>

      <nav className="rc-cta" aria-label={labels.eventos.title}>
        <Link to="/eventos" className="btn btn--primary">{l.cta.eventos}</Link>
        <Link to="/como-llegar" className="btn btn--ghost">{l.cta.comoLlegar}</Link>
      </nav>
    </div>
  )
}
