import { useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useApp } from '../context/AppContext'
import { mediaUrl } from '../helpers/mediaUrl'
import pasosFotos from '../../content/pasos-fotos.json'
import Flecha from './Flecha'
import { dayNumber, easter, shift, today, type Dia } from '../helpers/calendario'

type Paso = {
  id: string
  nombre: string
  descripcion: string
}

type ProgramaDia = {
  dia: string
  texto: string
  recorrido: string
  /** Days from Easter Sunday, so each card can show this year's date. */
  pascua: number
  pasos: readonly Paso[]
}

/** Photo path per paso id, shared by every language. Empty string = no photo yet. */
const PASO_FOTOS: Record<string, string> = pasosFotos

const EASE = [0.22, 1, 0.36, 1] as const

/** Cover for days whose pasos have no photo yet. */
const PORTADA = 'media/images/semana-santa/hero-pasos-noche.webp'

/** The coming Holy Week: this year's, or next year's once Easter Monday has passed. */
function proximaPascua(hoy: Dia): Dia {
  const pascua = easter(hoy.y)
  return dayNumber(hoy) > dayNumber(shift(pascua, 1)) ? easter(hoy.y + 1) : pascua
}

type Props = {
  colophon: string
  rule: ReactNode
}

export default function SemanaSantaProgram({ colophon, rule }: Props) {
  const { labels, lang } = useApp()
  const event = labels.semanaSanta
  const dias = event.programa as readonly ProgramaDia[]
  const reduce = useReducedMotion()

  const hoy = useMemo(today, [])
  const pascua = useMemo(() => proximaPascua(hoy), [hoy])
  const fechas = useMemo(() => {
    const locale = lang === 'en' ? 'en-US' : 'es-CO'
    const part = (opts: Intl.DateTimeFormatOptions, date: Date) =>
      new Intl.DateTimeFormat(locale, { ...opts, timeZone: 'UTC' }).format(date).replace('.', '')
    return dias.map((d) => {
      const f = shift(pascua, d.pascua)
      const date = new Date(Date.UTC(f.y, f.m, f.d))
      const dia = part({ weekday: 'short' }, date)
      const mes = part({ month: 'short' }, date)
      return { dn: dayNumber(f), texto: lang === 'en' ? `${dia} ${mes} ${f.d}` : `${dia} ${f.d} ${mes}` }
    })
  }, [dias, pascua, lang])

  // During Holy Week, open on today's procession.
  const [active, setActive] = useState(() => Math.max(0, fechas.findIndex((f) => f.dn === dayNumber(hoy))))
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const total = dias.length
  const dia = dias[active]

  const select = (next: number, focus = false) => {
    const target = (next + total) % total
    if (target === active) return
    setActive(target)
    setPasoIdx(0)
    const tab = tabRefs.current[target]
    if (!tab) return
    if (focus) tab.focus()
    // Center the chosen day in the strip without moving the page vertically.
    const strip = tab.parentElement
    if (strip && strip.scrollWidth > strip.clientWidth) {
      strip.scrollTo({
        left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2,
        behavior: reduce ? 'auto' : 'smooth',
      })
    }
  }

  const onTabKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, number> = {
      ArrowRight: active + 1,
      ArrowLeft: active - 1,
      Home: 0,
      End: total - 1,
    }
    if (e.key in moves) {
      e.preventDefault()
      select(moves[e.key], true)
    }
  }

  const [pasoIdx, setPasoIdx] = useState(0)
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([])

  const pasos = dia.pasos
  const paso = pasos[Math.min(pasoIdx, pasos.length - 1)]
  const foto = paso ? PASO_FOTOS[paso.id] : ''

  const showPaso = (next: number, focus = false) => {
    const target = (next + pasos.length) % pasos.length
    setPasoIdx(target)
    const thumb = thumbRefs.current[target]
    if (!thumb) return
    if (focus) thumb.focus()
    const row = thumb.parentElement
    if (row && row.scrollWidth > row.clientWidth) {
      row.scrollTo({
        left: thumb.offsetLeft - (row.clientWidth - thumb.offsetWidth) / 2,
        behavior: reduce ? 'auto' : 'smooth',
      })
    }
  }

  const onThumbKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, number> = {
      ArrowRight: pasoIdx + 1,
      ArrowLeft: pasoIdx - 1,
      Home: 0,
      End: pasos.length - 1,
    }
    if (e.key in moves) {
      e.preventDefault()
      showPaso(moves[e.key], true)
    }
  }

  return (
    <section className="ss-program sse" aria-labelledby="ss-programa-title">
      <div className="ss-program__head">
        <p className="page-header__eyebrow">{colophon}</p>
        <h2 id="ss-programa-title">{event.programaTitle}</h2>
        <p>{event.programaIntro}</p>
        {rule}
      </div>

      <div className="sse-stage">
        <div className="sse-days">
          <div className="sse-days__strip" role="tablist" aria-label={event.programaDiasLabel}>
            {dias.map((d, i) => {
              const portada = d.pasos.map((p) => PASO_FOTOS[p.id]).find(Boolean) || PORTADA
              const n = d.pasos.length
              return (
                <button
                  key={d.dia}
                  ref={(el) => {
                    tabRefs.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  id={`sse-tab-${i}`}
                  aria-selected={i === active}
                  aria-controls="sse-panel"
                  tabIndex={i === active ? 0 : -1}
                  className={`sse-dcard${i === active ? ' is-active' : ''}`}
                  onClick={() => select(i)}
                  onKeyDown={onTabKeyDown}
                >
                  <img src={mediaUrl(portada)} alt="" loading="lazy" decoding="async" />
                  <span className="sse-dcard__body">
                    <small>{fechas[i].texto}</small>
                    <b>{d.dia}</b>
                    {n > 0 && (
                      <i>{n === 1 ? event.programaUnPaso : event.programaVariosPasos.replace('{n}', String(n))}</i>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="sse-days__bar">
            <button
              type="button"
              aria-label={event.programaDiaAnterior}
              onClick={() => select(active - 1)}
              disabled={active === 0}
            >
              <Flecha dir="izq" plano />
            </button>
            <span className="sse-days__dots" aria-hidden="true">
              {dias.map((d, i) => (
                <span key={d.dia} className={i === active ? 'is-on' : undefined} />
              ))}
            </span>
            <button
              type="button"
              aria-label={event.programaDiaSiguiente}
              onClick={() => select(active + 1)}
              disabled={active === total - 1}
            >
              <Flecha plano />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            id="sse-panel"
            role="tabpanel"
            aria-labelledby={`sse-tab-${active}`}
            className="sse-panel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.01 : 0.25, ease: EASE }}
          >
            <div className="sse-intro">
              <h3 className="sse-intro__title">{dia.dia}</h3>
              <p className="sse-intro__text">{dia.texto}</p>
              {dia.recorrido && (
                <p className="sse-intro__route">
                  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
                    <path
                      d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <circle cx="12" cy="10" r="2.3" fill="currentColor" />
                  </svg>
                  {dia.recorrido}
                </p>
              )}
            </div>

            {paso && (
              <div className="sse-viewer">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.figure
                    key={paso.id}
                    className="sse-figure"
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduce ? 0.01 : 0.3, ease: EASE }}
                  >
                    <div className={`sse-figure__media${foto ? '' : ' is-empty'}`}>
                      {foto ? (
                        <img src={mediaUrl(foto)} alt={paso.nombre} decoding="async" />
                      ) : (
                        <span className="sse-figure__placeholder" aria-hidden="true">
                          {paso.nombre}
                        </span>
                      )}
                    </div>
                    <figcaption className="sse-figure__caption">
                      <div>
                        {pasos.length > 1 && (
                          <span className="sse-figure__num">
                            {String(pasoIdx + 1).padStart(2, '0')} / {String(pasos.length).padStart(2, '0')}
                          </span>
                        )}
                        <h4 className="sse-figure__name">{paso.nombre}</h4>
                      </div>
                      <p className="sse-figure__desc">{paso.descripcion}</p>
                    </figcaption>
                  </motion.figure>
                </AnimatePresence>

                {pasos.length > 1 && (
                  <div className="sse-thumbs" role="group" aria-label={event.programaPasosLabel}>
                    {pasos.map((p, n) => {
                      const thumb = PASO_FOTOS[p.id]
                      const current = n === pasoIdx
                      return (
                        <button
                          key={p.id}
                          ref={(el) => {
                            thumbRefs.current[n] = el
                          }}
                          type="button"
                          className={`sse-thumb${current ? ' is-active' : ''}${thumb ? '' : ' is-empty'}`}
                          aria-label={p.nombre}
                          aria-current={current ? 'true' : undefined}
                          tabIndex={current ? 0 : -1}
                          onClick={() => showPaso(n)}
                          onKeyDown={onThumbKeyDown}
                        >
                          {thumb ? (
                            <img src={mediaUrl(thumb)} alt="" loading="lazy" decoding="async" />
                          ) : (
                            <span aria-hidden="true">{String(n + 1).padStart(2, '0')}</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="ss-program__note">
        <span aria-hidden="true">✦</span> {event.programaNota}
      </p>
    </section>
  )
}
