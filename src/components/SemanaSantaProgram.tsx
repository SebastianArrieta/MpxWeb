import { useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useApp } from '../context/AppContext'
import { mediaUrl } from '../helpers/mediaUrl'
import pasosFotos from '../../content/pasos-fotos.json'

type Tono = 'dolores' | 'ramos' | 'noche' | 'gloria'

type Paso = {
  id: string
  nombre: string
  descripcion: string
}

type ProgramaDia = {
  dia: string
  texto: string
  recorrido: string
  tono: Tono
  pasos: readonly Paso[]
}

/** Photo path per paso id, shared by every language. Empty string = no photo yet. */
const PASO_FOTOS: Record<string, string> = pasosFotos

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'] as const

function roman(i: number) {
  return ROMAN[i] ?? String(i + 1)
}

const EASE = [0.22, 1, 0.36, 1] as const

type Props = {
  colophon: string
  rule: ReactNode
}

export default function SemanaSantaProgram({ colophon, rule }: Props) {
  const { labels } = useApp()
  const event = labels.semanaSanta
  const dias = event.programa as readonly ProgramaDia[]
  const reduce = useReducedMotion()

  const [active, setActive] = useState(0)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const railRef = useRef<HTMLOListElement | null>(null)

  const total = dias.length
  const dia = dias[active]

  const select = (next: number, focus = false) => {
    const target = (next + total) % total
    if (target === active) return
    setActive(target)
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

  // Mouse users get drag-to-scroll on the floats rail; touch and trackpads scroll natively.
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)

  const onRailPointerDown = (e: ReactPointerEvent<HTMLOListElement>) => {
    if (e.pointerType !== 'mouse' || !railRef.current) return
    drag.current = { x: e.clientX, left: railRef.current.scrollLeft, moved: false }
  }

  const onRailPointerMove = (e: ReactPointerEvent<HTMLOListElement>) => {
    const rail = railRef.current
    if (!drag.current || !rail) return
    const dx = e.clientX - drag.current.x
    if (!drag.current.moved && Math.abs(dx) > 4) {
      drag.current.moved = true
      rail.setPointerCapture(e.pointerId)
      rail.classList.add('is-dragging')
    }
    if (drag.current.moved) rail.scrollLeft = drag.current.left - dx
  }

  const endRailDrag = () => {
    drag.current = null
    railRef.current?.classList.remove('is-dragging')
  }

  return (
    <section className="ss-program sse" aria-labelledby="ss-programa-title">
      <div className="ss-program__head">
        <p className="page-header__eyebrow">{colophon}</p>
        <h2 id="ss-programa-title">{event.programaTitle}</h2>
        <p>{event.programaIntro}</p>
        {rule}
      </div>

      <div className={`sse-stage sse-stage--${dia.tono}`}>
        <div className="sse-days">
          <div className="sse-days__strip" role="tablist" aria-label={event.programaDiasLabel}>
            {dias.map((d, i) => (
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
                className={`sse-day${i === active ? ' is-active' : ''}`}
                onClick={() => select(i)}
                onKeyDown={onTabKeyDown}
              >
                {d.dia}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            id="sse-panel"
            role="tabpanel"
            aria-labelledby={`sse-tab-${active}`}
            className="sse-panel"
            initial={{ opacity: 0, y: reduce ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -8 }}
            transition={{ duration: reduce ? 0.01 : 0.35, ease: EASE }}
          >
            <div className="sse-intro">
              <p className="sse-intro__eyebrow">
                {event.programaDiaDe.replace('{n}', roman(active)).replace('{total}', roman(total - 1))}
              </p>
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

            {dia.pasos.length > 0 && (
              <div className="sse-pasos">
                <div className="sse-pasos__head">
                  <p className="sse-pasos__label">
                    {event.programaPasosLabel} <span aria-hidden="true">· {dia.pasos.length}</span>
                  </p>
                </div>

                <ol
                  ref={railRef}
                  className="sse-rail"
                  onPointerDown={onRailPointerDown}
                  onPointerMove={onRailPointerMove}
                  onPointerUp={endRailDrag}
                  onPointerCancel={endRailDrag}
                  onPointerLeave={endRailDrag}
                >
                  {dia.pasos.map((paso, n) => {
                    const foto = PASO_FOTOS[paso.id]
                    return (
                      <motion.li
                        key={paso.id}
                        className={`sse-card${foto ? '' : ' is-empty'}`}
                        initial={reduce ? false : { opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5, delay: reduce ? 0 : 0.1 + Math.min(n, 4) * 0.08, ease: EASE }}
                      >
                        {foto ? (
                          <img className="sse-card__img" src={mediaUrl(foto)} alt={paso.nombre} loading="lazy" decoding="async" draggable={false} />
                        ) : (
                          <svg className="sse-card__candle" viewBox="0 0 24 48" aria-hidden="true">
                            <path d="M12 3c2.6 3.4 3.2 6.2 0 9.5C8.8 9.2 9.4 6.4 12 3Z" fill="currentColor" />
                            <rect x="8.5" y="15" width="7" height="30" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
                          </svg>
                        )}
                        <div className="sse-card__copy">
                          <span className="sse-card__tag">
                            {String(n + 1).padStart(2, '0')} · {event.programaPasoTag}
                          </span>
                          <h3 className="sse-card__name">{paso.nombre}</h3>
                          <p className="sse-card__desc">{paso.descripcion}</p>
                        </div>
                      </motion.li>
                    )
                  })}
                </ol>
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
