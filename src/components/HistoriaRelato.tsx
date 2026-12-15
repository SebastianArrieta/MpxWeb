import { useEffect, useMemo, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'motion/react'
import { useApp } from '../context/AppContext'
import { mediaUrl } from '../helpers/mediaUrl'

type Line = { kicker: string; text: string; big: boolean }
type Scene = {
  image: string
  focal: readonly number[]
  chapter: string
  map: boolean
  lines: readonly Line[]
}

/* ------------------------------------------------------------------ */
/* Filigree rosette: gold wire drawn as SVG paths (viewBox -100..100). */
/* ------------------------------------------------------------------ */

type Wire = { d: string; width: number }

const TAU = Math.PI * 2

const spiral = (cx: number, cy: number, r: number, turns: number, a0: number, dir = 1) => {
  const steps = Math.round(60 * turns)
  let d = ''
  for (let i = 0; i <= steps; i++) {
    const k = i / steps
    const a = a0 + dir * k * turns * TAU
    const rr = r * (1 - k * 0.92)
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)}`
  }
  return d
}

const teardrop = (a: number, r0: number, r1: number, w: number) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const p = (r: number, o: number) => `${(c * r - s * o).toFixed(2)} ${(s * r + c * o).toFixed(2)}`
  const mid = r0 + (r1 - r0) * 0.2
  return `M${p(r0, 0)} C${p(mid, w)} ${p(r1, w * 1.1)} ${p(r1, 0)} C${p(r1, -w * 1.1)} ${p(mid, -w)} ${p(r0, 0)}`
}

const buildFiligree = (): Wire[] => {
  const wires: Wire[] = [
    { d: 'M0 -96 A96 96 0 1 1 -0.01 -96', width: 1.6 },
    { d: 'M0 -90 A90 90 0 1 1 -0.01 -90', width: 0.8 },
  ]
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    wires.push({ d: teardrop(a, 58, 88, 9), width: 1.2 })
    wires.push({ d: spiral(Math.cos(a) * 75, Math.sin(a) * 75, 6.5, 2.2, a, i % 2 ? 1 : -1), width: 0.7 })
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU
    wires.push({ d: teardrop(a, 20, 56, 13), width: 1.3 })
    wires.push({ d: spiral(Math.cos(a) * 40, Math.sin(a) * 40, 9, 2.6, a), width: 0.8 })
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU
    wires.push({ d: spiral(Math.cos(a) * 93, Math.sin(a) * 93, 2.6, 1.4, a), width: 0.6 })
  }
  wires.push({ d: spiral(0, 0, 16, 3.2, 0), width: 1 })
  return wires
}

/* ------------------------------------------------------------------ */

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const ease = (t: number) => t * t * (3 - 2 * t)
/** 0 → 1 → 0 window between a and b with soft edges. */
const band = (t: number, a: number, b: number, fade = 0.06) => clamp(Math.min((t - a) / fade, (b - t) / fade))

/** Share of a scene during which the next photo comes into focus. */
const IN = 0.32
/** Point of a scene where the current photo starts to leave. */
const OUT = 1 - IN
/** Lines only show while the photo is still, never during a dissolve. */
const SPANS: readonly [number, number][] = [
  [0.05, 0.34],
  [0.37, 0.64],
]

const PHOTO_FILTER = 'sepia(.22) saturate(.95) brightness(.8) contrast(1.05)'
const MAP_FILTER = 'sepia(.55) brightness(.42) contrast(1.15)'

export default function HistoriaRelato() {
  const { labels } = useApp()
  const relato = labels.historia.relato
  const scenes = relato.scenes as readonly Scene[]
  const reduce = useReducedMotion()
  const wires = useMemo(buildFiligree, [])

  if (reduce) return <StaticRelato scenes={scenes} wires={wires} />

  return <LiveRelato scenes={scenes} wires={wires} />
}

type ViewProps = { scenes: readonly Scene[]; wires: Wire[] }

function LiveRelato({ scenes, wires }: ViewProps) {
  const { labels } = useApp()
  const relato = labels.historia.relato

  const sectionRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const photoRefs = useRef<(HTMLImageElement | null)[]>([])
  const lineRefs = useRef<(HTMLParagraphElement | null)[][]>([])
  const wireRefs = useRef<(SVGPathElement | null)[]>([])
  const filRef = useRef<SVGSVGElement | null>(null)
  const dustRef = useRef<HTMLCanvasElement | null>(null)
  const hudNumRef = useRef<HTMLElement | null>(null)
  const hudNameRef = useRef<HTMLSpanElement | null>(null)
  const barRef = useRef<HTMLElement | null>(null)
  const cueRef = useRef<HTMLDivElement | null>(null)
  const ctaRef = useRef<HTMLAnchorElement | null>(null)

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    const canvas = dustRef.current
    const ctx = canvas?.getContext('2d')
    if (!section || !stage || !canvas || !ctx) return

    const N = scenes.length
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let W = stage.clientWidth
    let H = stage.clientHeight

    const resize = () => {
      W = stage.clientWidth
      H = stage.clientHeight
      canvas.width = W * dpr
      canvas.height = H * dpr
      last = -1
    }

    /** Screen position of a photo's focal point under object-fit: cover. */
    const focalPx = (i: number): [number, number] => {
      const img = photoRefs.current[i]
      const [fx, fy] = scenes[i].focal
      if (!img) return [W / 2, H / 2]
      const w = img.naturalWidth || 1500
      const h = img.naturalHeight || 1000
      const k = Math.max(W / w, H / h)
      const dw = w * k
      const dh = h * k
      return [(W - dw) * fx + fx * dw, (H - dh) * fy + fy * dh]
    }

    // Gold dust drifting toward the camera; it rushes when the reader scrolls.
    const motes = Array.from({ length: 80 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() }))
    const drawDust = (speed: number) => {
      const cw = canvas.width
      const ch = canvas.height
      ctx.clearRect(0, 0, cw, ch)
      for (const m of motes) {
        m.z -= 0.0012 + speed * 1.1
        m.x += Math.sin((m.z + m.y) * 9) * 0.0005
        if (m.z <= 0.02) {
          m.z = 1
          m.x = Math.random() * 2 - 1
          m.y = Math.random() * 2 - 1
        }
        const sx = cw / 2 + (m.x / m.z) * cw * 0.35
        const sy = ch / 2 + (m.y / m.z) * ch * 0.35
        ctx.fillStyle = `rgba(255, 210, 130, ${(1 - m.z) * 0.55})`
        ctx.beginPath()
        ctx.arc(sx, sy, (1 - m.z) * 2.4 * dpr, 0, TAU)
        ctx.fill()
      }
    }

    const readTarget = () => {
      const rect = section.getBoundingClientRect()
      const total = rect.height - H
      return total > 0 ? clamp(-rect.top / total) : 0
    }

    let target = readTarget()
    let cur = target
    let last = -1
    let raf = 0
    let running = false

    const render = (g: number) => {
      scenes.forEach((scene, i) => {
        const t = g - i
        const img = photoRefs.current[i]
        const isLast = i === N - 1

        if (img) {
          let opacity = 0
          let scale = 1
          let blur = 0
          let z = 1
          if (t >= -IN && t < 0) {
            // Incoming: comes out of focus into focus, on top of the previous photo.
            const e = ease((t + IN) / IN)
            opacity = e
            blur = (1 - e) * 16
            scale = 1.14 - 0.14 * e
            z = 2
          } else if (t >= 0 && (t <= OUT || isLast)) {
            // Still: a slow push towards the focal point.
            opacity = 1
            scale = 1 + 0.07 * clamp(t / OUT)
          } else if (t > OUT && t <= 1) {
            // Outgoing: dives in and dissolves into blur.
            const e = ease((t - OUT) / IN)
            opacity = 1
            scale = 1.07 + 0.55 * e
            blur = e * 16
          }
          const [fx, fy] = focalPx(i)
          const base = scene.map ? MAP_FILTER : PHOTO_FILTER
          img.style.transformOrigin = `${fx}px ${fy}px`
          img.style.opacity = String(opacity)
          img.style.transform = `scale(${scale})`
          img.style.filter = blur > 0.2 ? `${base} blur(${blur.toFixed(1)}px)` : base
          img.style.zIndex = String(z)
          img.style.visibility = opacity > 0 ? 'visible' : 'hidden'
        }

        if (i === 0) {
          // The filigree weaves itself, then the camera dives into its centre.
          const draw = clamp(0.1 + t / 0.5)
          wireRefs.current.forEach((w, k) => {
            if (w) w.style.strokeDashoffset = String(1 - clamp(draw * 1.6 - (k / wires.length) * 0.6))
          })
          const fil = filRef.current
          if (fil) {
            const dive = ease(clamp((t - OUT) / IN))
            const size = Math.min(W, H) * 0.78 * (1 + dive * 8)
            fil.style.transform = `translate(${W / 2 - size / 2}px, ${H / 2 - size / 2}px) scale(${size / 200}) rotate(${clamp(t) * 30}deg)`
            fil.style.opacity = String(t > 1 ? 0 : 1 - ease(clamp((t - 0.8) / 0.2)))
            fil.style.filter = `drop-shadow(0 0 6px rgb(226 173 74 / 0.55)) blur(${(dive * 6).toFixed(1)}px)`
          }
        }

        lineRefs.current[i]?.forEach((line, j) => {
          if (!line) return
          const [a, b] = SPANS[j] ?? SPANS[SPANS.length - 1]
          const k = isLast && j === scene.lines.length - 1 ? clamp((t - a) / 0.06) : band(t, a, b)
          line.style.opacity = String(k)
          line.style.transform = `translateY(${((1 - clamp((t - a) / 0.1)) * 20).toFixed(1)}px)`
          line.style.filter = k < 1 ? `blur(${((1 - k) * 5).toFixed(1)}px)` : 'none'
        })
      })

      const idx = clamp(Math.floor(g + 0.15), 0, N - 1)
      if (hudNumRef.current) hudNumRef.current.textContent = String(idx)
      if (hudNameRef.current) hudNameRef.current.textContent = scenes[idx].chapter
      if (barRef.current) barRef.current.style.transform = `scaleX(${cur})`
      if (cueRef.current) cueRef.current.style.opacity = cur < 0.01 ? '1' : '0'
      if (ctaRef.current) {
        const shown = cur > 0.97
        ctaRef.current.style.opacity = shown ? '1' : '0'
        ctaRef.current.style.visibility = shown ? 'visible' : 'hidden'
      }
    }

    const frame = () => {
      const prev = cur
      cur += (target - cur) * 0.08
      if (Math.abs(target - cur) < 0.00005) cur = target
      drawDust(Math.abs(cur - prev))
      if (cur !== last) {
        last = cur
        render(cur * N)
      }
      raf = requestAnimationFrame(frame)
    }

    const onScroll = () => {
      target = readTarget()
    }

    // Only animate while the story is on screen.
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true
        target = readTarget()
        raf = requestAnimationFrame(frame)
      } else if (!entry.isIntersecting && running) {
        running = false
        cancelAnimationFrame(raf)
      }
    })

    resize()
    render(cur * N)
    io.observe(section)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', resize)
    photoRefs.current.forEach((img) => img?.addEventListener('load', resize))

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', resize)
      photoRefs.current.forEach((img) => img?.removeEventListener('load', resize))
    }
  }, [scenes, wires])

  return (
    <>
      <section
        ref={sectionRef}
        className="relato"
        aria-label={relato.ariaLabel}
        style={{ '--relato-scenes': scenes.length } as CSSProperties}
      >
        <h1 className="relato__title">{labels.historia.title}</h1>
        <div ref={stageRef} className="relato__stage">
          {scenes.map((scene, i) =>
            scene.image ? (
              <img
                key={scene.image}
                ref={(el) => {
                  photoRefs.current[i] = el
                }}
                className="relato__photo"
                src={mediaUrl(scene.image)}
                alt=""
                decoding="async"
                loading={i < 3 ? 'eager' : 'lazy'}
                style={{ objectPosition: `${scene.focal[0] * 100}% ${scene.focal[1] * 100}%` }}
              />
            ) : null,
          )}

          <svg ref={filRef} className="relato__filigree" viewBox="-100 -100 200 200" aria-hidden="true">
            {wires.map((w, k) => (
              <path
                key={k}
                ref={(el) => {
                  wireRefs.current[k] = el
                }}
                d={w.d}
                strokeWidth={w.width}
                pathLength={1}
              />
            ))}
          </svg>

          <canvas ref={dustRef} className="relato__dust" aria-hidden="true" />
          <div className="relato__vignette" aria-hidden="true" />

          <div className="relato__lines">
            {scenes.map((scene, i) =>
              scene.lines.map((line, j) => (
                <p
                  key={`${i}-${j}`}
                  ref={(el) => {
                    lineRefs.current[i] ??= []
                    lineRefs.current[i][j] = el
                  }}
                  className={`relato__line${line.big ? ' relato__line--big' : ''}`}
                >
                  {line.kicker && <span className="relato__kicker">{line.kicker}</span>}
                  <span className="relato__text">{line.text}</span>
                </p>
              )),
            )}
          </div>

          <p className="relato__hud" aria-hidden="true">
            <b ref={hudNumRef}>0</b>
            <span ref={hudNameRef}>{scenes[0]?.chapter}</span>
          </p>

          <div ref={cueRef} className="relato__cue" aria-hidden="true">
            <span className="relato__mouse" />
            {relato.scrollCue}
          </div>

          <Link ref={ctaRef} to="/que-ver" className="relato__cta">
            {relato.cta} →
          </Link>

          <div className="relato__bar" aria-hidden="true">
            <i ref={barRef} />
          </div>
        </div>
      </section>
      <p className="relato__credits">{relato.credits}</p>
    </>
  )
}

/** Reduced motion: the same story as a calm sequence of photos and text. */
function StaticRelato({ scenes, wires }: ViewProps) {
  const { labels } = useApp()
  const relato = labels.historia.relato

  return (
    <section className="relato relato--static" aria-label={relato.ariaLabel}>
      <h1 className="relato__title">{labels.historia.title}</h1>
      {scenes.map((scene, i) => (
        <figure key={i} className={`relato__scene${scene.map ? ' is-map' : ''}`}>
          {scene.image ? (
            <img src={mediaUrl(scene.image)} alt="" loading="lazy" decoding="async" />
          ) : (
            <svg className="relato__filigree relato__filigree--still" viewBox="-100 -100 200 200" aria-hidden="true">
              {wires.map((w, k) => (
                <path key={k} d={w.d} strokeWidth={w.width} />
              ))}
            </svg>
          )}
          <figcaption>
            {scene.lines.map((line, j) => (
              <p key={j} className={`relato__line${line.big ? ' relato__line--big' : ''}`}>
                {line.kicker && <span className="relato__kicker">{line.kicker}</span>}
                <span className="relato__text">{line.text}</span>
              </p>
            ))}
          </figcaption>
        </figure>
      ))}
      <Link to="/que-ver" className="relato__cta">
        {relato.cta} →
      </Link>
      <p className="relato__credits">{relato.credits}</p>
    </section>
  )
}
