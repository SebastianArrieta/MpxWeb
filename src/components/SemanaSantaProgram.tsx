import { useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useApp } from '../context/AppContext'
import { mediaUrl } from '../helpers/mediaUrl'
import pasosFotos from '../../content/pasos-fotos.json'

type Paso = {
  id: string
  nombre: string
  descripcion: string
}

type ProgramaDia = {
  dia: string
  texto: string
  recorrido: string
  pasos: readonly Paso[]
}

/** Photo path per paso id, shared by every language. Empty string = no photo yet. */
const PASO_FOTOS: Record<string, string> = pasosFotos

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

      <div className="sse-stage">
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

            {dia.pasos.length > 0 && (
              <div className="sse-pasos">
                <ol
                  ref={railRef}
                  className="sse-rail"
                  aria-label={event.programaPasosLabel}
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
                        initial={reduce ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: reduce ? 0 : 0.08 + Math.min(n, 4) * 0.06, ease: EASE }}
                      >
                        <div className="sse-card__media">
                          {foto && (
                            <img
                              className="sse-card__img"
                              src={mediaUrl(foto)}
                              alt={paso.nombre}
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                            />
                          )}
                        </div>
                        <div className="sse-card__caption">
                          {dia.pasos.length > 1 && (
                            <span className="sse-card__num" aria-hidden="true">
                              {String(n + 1).padStart(2, '0')}
                            </span>
                          )}
                          <h4 className="sse-card__name">{paso.nombre}</h4>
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
