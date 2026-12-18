import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Link } from './LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from './Reveal'
import { mediaUrl } from '../helpers/mediaUrl'
import Flecha from './Flecha'
import '../styles/festijazz.css'

type CursorNote = {
  id: number
  x: number
  y: number
  dx: number
  rot: number
  glyph: string
}

const NOTE_GLYPHS = ['♪', '♫', '♩'] as const

const MAX_CURSOR_NOTES = 12
const NOTE_LIFETIME_MS = 950
const TRAIL_THROTTLE_MS = 105
const TRAIL_MIN_DIST_PX = 28

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function hasFinePointer() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: fine)').matches
  )
}

function isIllustration(src: string) {
  return src.startsWith('media/illustrations/')
}

export default function FestijazzExperience() {
  const { labels } = useApp()
  const event = labels.festivalJazz
  const posters = event.afiches
  const postersNewestFirst = [...posters.items].sort((a, b) => Number(b.year) - Number(a.year))

  const [reduced, setReduced] = useState(prefersReducedMotion)
  const [finePointer, setFinePointer] = useState(hasFinePointer)
  const [notes, setNotes] = useState<CursorNote[]>([])
  const postersRef = useRef<HTMLDivElement | null>(null)

  const noteIdRef = useRef(0)
  const glyphIdxRef = useRef(0)
  const lastSpawnTimeRef = useRef(0)
  const lastPosRef = useRef<{ x: number; y: number } | null>(null)
  const noteTimersRef = useRef<Set<number>>(new Set())

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointerMq = window.matchMedia('(pointer: fine)')

    const onMotionChange = (e: MediaQueryListEvent) => setReduced(e.matches)
    const onPointerChange = (e: MediaQueryListEvent) => setFinePointer(e.matches)

    motionMq.addEventListener('change', onMotionChange)
    pointerMq.addEventListener('change', onPointerChange)
    return () => {
      motionMq.removeEventListener('change', onMotionChange)
      pointerMq.removeEventListener('change', onPointerChange)
    }
  }, [])

  useEffect(() => {
    if (reduced) {
      setNotes([])
    }
  }, [reduced])

  useEffect(() => {
    const timers = noteTimersRef.current
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId))
      timers.clear()
    }
  }, [])

  const pushNotes = useCallback((batch: CursorNote[]) => {
    if (batch.length === 0) return
    setNotes((prev) => [...prev, ...batch].slice(-MAX_CURSOR_NOTES))

    const ids = new Set(batch.map((n) => n.id))
    const timerId = window.setTimeout(() => {
      noteTimersRef.current.delete(timerId)
      setNotes((prev) => prev.filter((n) => !ids.has(n.id)))
    }, NOTE_LIFETIME_MS)
    noteTimersRef.current.add(timerId)
  }, [])

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (reduced || !finePointer || e.pointerType === 'touch') return

      const now = performance.now()
      if (now - lastSpawnTimeRef.current < TRAIL_THROTTLE_MS) return

      const prev = lastPosRef.current
      if (prev && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < TRAIL_MIN_DIST_PX) {
        return
      }

      lastSpawnTimeRef.current = now
      lastPosRef.current = { x: e.clientX, y: e.clientY }

      const id = ++noteIdRef.current
      const glyph = NOTE_GLYPHS[glyphIdxRef.current++ % NOTE_GLYPHS.length]
      const spread = (id % 5) - 2
      pushNotes([
        {
          id,
          x: e.clientX,
          y: e.clientY,
          dx: spread * 8,
          rot: spread * 6,
          glyph,
        },
      ])
    },
    [finePointer, pushNotes, reduced],
  )

  return (
    <div
      className={`page event-detail event-detail--festivalJazz jazz-page${reduced ? ' is-reduced' : ''}`}
      onPointerMove={handlePointerMove}
    >
      {!reduced && (
        <div className="jazz-cursor-layer" aria-hidden="true">
          {notes.map((n) => (
            <span
              key={n.id}
              className="jazz-cursor-note"
              style={
                {
                  left: n.x,
                  top: n.y,
                  '--dx': `${n.dx}px`,
                  '--rot': `${n.rot}deg`,
                } as CSSProperties
              }
            >
              {n.glyph}
            </span>
          ))}
        </div>
      )}

      <header className="jazz-hero">
        <div className="jazz-hero__copy">
          <p className="jazz-label">{event.heroLabel}</p>
          <h1>{event.title}</h1>
          <p className="jazz-hero__tagline">{event.tagline}</p>
          <ul className="jazz-hero__facts">
            {event.heroFacts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
        <figure className="jazz-hero__media">
          <img
            src={mediaUrl(event.heroImage)}
            alt={event.heroAlt}
            loading="eager"
            decoding="async"
          />
          <figcaption className="jazz-credit">{event.heroCredit}</figcaption>
        </figure>
      </header>

      <Reveal className="jazz-intro">
        <h2>{event.introTitle}</h2>
        <p>{event.introText}</p>
      </Reveal>

      <div className="jazz-temas">
        {event.temas.map((tema) => {
          const art = tema.images.length === 1 && isIllustration(tema.images[0])
          const mediaClass = [
            'jazz-tema__media',
            tema.images.length > 1 ? 'jazz-tema__media--pair' : '',
            art ? 'jazz-tema__media--art' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <section
              key={tema.id}
              id={tema.id}
              className="jazz-tema"
              aria-labelledby={`jazz-tema-${tema.id}`}
            >
              <figure className={mediaClass}>
                {tema.images.map((src, i) => (
                  <img
                    key={src}
                    src={mediaUrl(src)}
                    alt={i === 0 ? tema.alt : ''}
                    loading="lazy"
                    decoding="async"
                  />
                ))}
                {tema.credit && <figcaption className="jazz-credit">{tema.credit}</figcaption>}
              </figure>
              <Reveal className="jazz-tema__copy">
                <p className="jazz-label">{tema.label}</p>
                <h2 id={`jazz-tema-${tema.id}`}>{tema.title}</h2>
                <p>{tema.text}</p>
                <p className="jazz-tema__meta">{tema.meta}</p>
              </Reveal>
            </section>
          )
        })}
      </div>

      <div className="jazz-sources">
        <p>{event.notaPrograma}</p>
        <nav aria-label={event.fuentesProgramaLabel}>
          <span>{event.fuentesProgramaLabel}:</span>
          {event.fuentesPrograma.map((source) => (
            <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
              {source.label}
            </a>
          ))}
        </nav>
      </div>

      {postersNewestFirst.length > 0 && (
        <section className="jazz-posters" aria-labelledby="jazz-posters-title">
          <div className="jazz-posters__head">
            <div>
              <p className="jazz-label">{posters.eyebrow}</p>
              <h2 id="jazz-posters-title">{posters.title}</h2>
              <p>{posters.intro}</p>
            </div>
            {postersNewestFirst.length > 3 && (
              <div className="jazz-posters__controls">
                <span>{posters.hint}</span>
                <button
                  type="button"
                  onClick={() =>
                    postersRef.current?.scrollBy({ left: -300, behavior: reduced ? 'auto' : 'smooth' })
                  }
                  aria-label={posters.prev}
                >
                  <Flecha dir="izq" plano />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    postersRef.current?.scrollBy({ left: 300, behavior: reduced ? 'auto' : 'smooth' })
                  }
                  aria-label={posters.next}
                >
                  <Flecha plano />
                </button>
              </div>
            )}
          </div>
          <div
            className="jazz-posters__viewport"
            ref={postersRef}
            tabIndex={0}
            role="region"
            aria-labelledby="jazz-posters-title"
          >
            <div className="jazz-posters__track">
              {postersNewestFirst.map((poster) => (
                <figure className="jazz-poster" key={poster.year}>
                  <a
                    className="jazz-poster__image"
                    href={mediaUrl(poster.src)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${poster.label} — ${posters.openLabel}`}
                  >
                    <img src={mediaUrl(poster.src)} alt={poster.label} loading="lazy" decoding="async" />
                  </a>
                  <figcaption>
                    <strong>{poster.label}</strong>
                    <span>{poster.credit}</span>
                    <a href={poster.url} target="_blank" rel="noreferrer">
                      {posters.sourceLabel}
                    </a>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="jazz-tips" aria-labelledby="jazz-tips-title">
        <h2 id="jazz-tips-title">{event.consejosTitle}</h2>
        <div>
          <ul>
            {event.consejos.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
          <Link to="/guia-practica#fechas" className="btn btn--primary">
            {event.consulta} <Flecha />
          </Link>
        </div>
      </section>
    </div>
  )
}
