import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'motion/react'
import { useApp } from '../context/AppContext'
import { mediaUrl } from '../helpers/mediaUrl'
import '../styles/historia-simbolos.css'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
const EASE = [0.22, 1, 0.36, 1] as const

/** Years stay plain (1537); large counts get the locale's thousands separator. */
const formatFigure = (n: number, locale: string) => (n >= 10000 ? n.toLocaleString(locale) : String(n))

/** Counts from 0 to `value` once it scrolls into view; static under reduced motion. */
function CountUp({ value, locale }: { value: number; locale: string }) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(reduce ? value : 0)

  useEffect(() => {
    if (reduce) {
      setShown(value)
      return
    }
    if (!inView) return
    let frame = 0
    const start = performance.now()
    const duration = 1600
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / duration)
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3))))
      if (k < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [inView, reduce, value])

  return (
    <span ref={ref} aria-hidden="true">
      {formatFigure(shown, locale)}
    </span>
  )
}

export default function Simbolos() {
  const { labels, lang } = useApp()
  const { bandera, escudo, himno, cifras, datos, datosTitle, datosEyebrow, creditsTitle } = labels.simbolos
  const locale = lang === 'en' ? 'en-US' : 'es-CO'
  const reduce = useReducedMotion()
  // -1 shows the intro card; 0..n-1 the selected part of the shield.
  const [active, setActive] = useState(-1)
  const current = active < 0 ? escudo.intro : escudo.parts[active]
  const counter =
    active < 0
      ? `${escudo.eyebrow} · ${escudo.year}`
      : `${String(active + 1).padStart(2, '0')} / ${String(escudo.parts.length).padStart(2, '0')}`

  return (
    <section className="simbolos" aria-labelledby="simbolos-title">
      <header className="simbolos__head">
        <p className="simbolos__eyebrow">{labels.historia.simbolosEyebrow}</p>
        <h2 id="simbolos-title">{labels.historia.simbolosTitle}</h2>
        <p>{labels.historia.simbolosIntro}</p>
        <svg className="simbolos__filete" viewBox="0 0 220 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <path d="M0 12h86M134 12h86" />
          <path d="M110 3c-8 0-12 5-12 9s4 9 12 9 12-5 12-9-4-9-12-9z" />
          <path d="M98 12c-4-6-9-6-12 0 3 6 8 6 12 0zM122 12c4-6 9-6 12 0-3 6-8 6-12 0z" />
          <circle cx="110" cy="12" r="2" fill="currentColor" />
        </svg>
      </header>

      {/* Escudo: imagen con puntos que explican cada figura */}
      <div className="simbolos-escudo">
        <div className="simbolos-escudo__vitrina">
          <div className="simbolos-escudo__img">
            <img src={mediaUrl(escudo.image)} alt={escudo.alt} loading="lazy" decoding="async" />
            {escudo.parts.map((part, i) => (
              <button
                key={part.label}
                type="button"
                className={`simbolos-punto${active === i ? ' is-on' : ''}`}
                style={{ left: `${part.x}%`, top: `${part.y}%` }}
                aria-label={part.title}
                aria-pressed={active === i}
                onClick={() => setActive(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
        <div className="simbolos-ficha">
          <div className="simbolos-ficha__cuerpo" key={active} aria-live="polite">
            <p className="simbolos-ficha__num">{counter}</p>
            <h3>{current.title}</h3>
            <p>{current.text}</p>
          </div>
          <div className="simbolos-ficha__nav" role="group" aria-label={escudo.partsLabel}>
            <button type="button" className={active < 0 ? 'is-on' : ''} aria-pressed={active < 0} onClick={() => setActive(-1)}>
              {escudo.intro.label}
            </button>
            {escudo.parts.map((part, i) => (
              <button key={part.label} type="button" className={active === i ? 'is-on' : ''} aria-pressed={active === i} onClick={() => setActive(i)}>
                {part.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bandera: tela que ondea al lado de su año */}
      <div className="simbolos-bandera">
        <div className="simbolos-bandera__mastil">
          <div className="simbolos-bandera__tela" role="img" aria-label={bandera.alt}>
            <span className="simbolos-bandera__pliegues" />
          </div>
        </div>
        <div className="simbolos-bandera__texto">
          <span className="simbolos-bandera__anio" aria-hidden="true">{bandera.year}</span>
          <h3>{bandera.eyebrow}</h3>
          <p>{bandera.description}</p>
          <p className="simbolos-bandera__nota">
            <b>{bandera.noteTitle}</b>
            {bandera.note}
          </p>
        </div>
      </div>

      {/* Himno: hoja de archivo con estrofas que aparecen al bajar */}
      <article className="simbolos-himno" aria-labelledby="simbolos-himno-title">
        <p className="simbolos__eyebrow">{himno.eyebrow}</p>
        <h3 id="simbolos-himno-title">{himno.heading}</h3>
        <p className="simbolos-himno__autor">
          {himno.lyricsBy} {himno.author}
        </p>
        <div className="simbolos-himno__coro">
          <span>{himno.coroTitle}</span>
          <p>{himno.coro}</p>
        </div>
        <ol className="simbolos-himno__estrofas">
          {himno.estrofas.map((estrofa, i) => (
            <motion.li
              key={i}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              <span className="simbolos-himno__num" aria-hidden="true">{ROMAN[i]}</span>
              <p>{estrofa}</p>
            </motion.li>
          ))}
        </ol>
      </article>

      {/* Datos: cifras grandes + ficha menor */}
      <div className="simbolos-datos">
        <p className="simbolos__eyebrow">{datosEyebrow}</p>
        <h3>{datosTitle}</h3>
        <dl className="simbolos-datos__cifras">
          {cifras.map((cifra) => (
            <div key={cifra.label} className="simbolos-cifra">
              <dt>{cifra.label}</dt>
              <dd className="simbolos-cifra__valor">
                <span className="simbolos-sr">{`${formatFigure(cifra.value, locale)} ${cifra.unit}`.trim()}</span>
                <CountUp value={cifra.value} locale={locale} />
                {cifra.unit && <small aria-hidden="true">{cifra.unit}</small>}
              </dd>
              <dd className="simbolos-cifra__detalle">{cifra.detail}</dd>
            </div>
          ))}
        </dl>
        <dl className="simbolos-datos__menores">
          {datos.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <footer className="simbolos-creditos">
        <details>
          <summary>{creditsTitle}</summary>
          <ul>
            <li>{labels.historia.relato.credits}</li>
            <li>{bandera.credit}</li>
            <li>{escudo.credit}</li>
          </ul>
        </details>
      </footer>
    </section>
  )
}
