import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from './LocaleLink'
import { mediaUrl } from '../helpers/mediaUrl'
import { useApp } from '../context/AppContext'
import placesData from '../../content/places/places.json'
import Flecha from './Flecha'
import '../styles/de-cerca.css'

export type Lugar = {
  lugar: string
  foto?: string
  ilus?: string
  mapa?: string
  historia: string
  dato: string
  visita: string
  momento?: string
}

export type Detalle = {
  id: string
  title: string
  place: string
  text: string
  thumb: string
  src: string
  alt: string
  credit: string
}

export type Sabor = {
  id: string
  title: string
  resumen: string
  text: string
  donde?: string
  thumb?: string
  src?: string
  alt?: string
  credit?: string
  icono?: string
}

/** A festivity of the year (used on /eventos). */
export type Fiesta = {
  id: string
  title: string
  fecha: string
  donde: string
  resumen: string
  text: string
  dato?: string
  thumb?: string
  src?: string
  alt?: string
  icono?: string
  destacado?: boolean
  enlace?: { to: string; label: string }
}

export type Seccion = {
  id: string
  title: string
  text: string
  lugares: Lugar[]
  detalles: Detalle[]
  sabores?: Sabor[]
  fiestas?: Fiesta[]
}

/** One tile of the mosaic and one step of the viewer. */
type Entry = {
  key: string
  kind: 'lugar' | 'detalle' | 'sabor' | 'fiesta'
  title: string
  sub: string
  text: string
  thumb?: string
  media?: string
  alt: string
  credit?: string
  dato?: string
  visita?: string
  momento?: string
  mapa?: string
  resumen?: string
  donde?: string
  icono?: string
  fecha?: string
  destacado?: boolean
  enlace?: { to: string; label: string }
}

/** Line icons for food tiles without a photo. */
const ICONOS: Record<string, ReactNode> = {
  queso: (
    <>
      <path d="M8 40l24-14 24 14-24 14z" />
      <path d="M8 40v6l24 14 24-14v-6" />
      <path d="M14 34l18-10 18 10" />
      <path d="M20 28l12-7 12 7" />
    </>
  ),
  jugo: (
    <>
      <path d="M18 18h28l-4 38H22z" />
      <path d="M20 30h24" />
      <path d="M36 18l6-12 6 2" />
      <circle cx="28" cy="40" r="2.5" />
      <circle cx="35" cy="46" r="2" />
    </>
  ),
  cruz: (
    <>
      <path d="M32 6v52" />
      <path d="M20 20h24" />
      <path d="M26 58h12" />
      <path d="M32 20l-6 10M32 20l6 10" />
    </>
  ),
  alfombra: (
    <>
      <path d="M10 18h44v28H10z" />
      <path d="M16 24h32v16H16z" />
      <path d="M32 26l5 6-5 6-5-6z" />
      <path d="M10 50v4M18 50v4M26 50v4M34 50v4M42 50v4M50 50v4" />
    </>
  ),
  bandera: (
    <>
      <path d="M14 58V6" />
      <path d="M14 8h34v24H14" />
      <path d="M29 14h4v12h-4zM25 18h12v4H25z" />
    </>
  ),
  vela: (
    <>
      <path d="M24 30h16v26H24z" />
      <path d="M32 30v-4" />
      <path d="M32 26c-5-5-1-10 0-16 1 6 5 11 0 16z" />
      <path d="M18 56h28" />
    </>
  ),
  dorsal: (
    <>
      <path d="M12 14h40v34H12z" />
      <circle cx="17" cy="19" r="1.6" />
      <circle cx="47" cy="19" r="1.6" />
      <path d="M22 38l4-14h3l-3 14M34 24h8l-6 14" />
      <path d="M18 54h28" />
    </>
  ),
  bombillo: (
    <>
      <path d="M4 10q28 14 56 0" />
      <path d="M32 17v6" />
      <path d="M27 23h10v4H27z" />
      <path d="M27 27c-6 3-6 15 5 17 11-2 11-14 5-17" />
      <path d="M26 52l-3 4M38 52l3 4M32 50v6" />
    </>
  ),
  fuego: (
    <>
      <circle cx="30" cy="42" r="12" />
      <path d="M22 36c4 2 12 2 16 0M20 44c6 2 14 2 20 0" />
      <path d="M38 30c4-6 2-12-2-16 0 6-6 6-6 12" />
      <path d="M44 34c4-2 6-6 6-10" />
    </>
  ),
}

const PLACES = Object.fromEntries(placesData.items.map((p) => [p.id, p]))
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * Orders a section for the mosaic: the first place with a photo leads (large
 * tile); without one, the first detail leads. Places come before details.
 */
function sectionEntries(sec: Seccion, lang: string): Entry[] {
  if (sec.fiestas?.length) {
    // Festivities keep their authored order: the first item is the lead tile.
    return sec.fiestas.map((f) => ({
      key: `fiesta-${f.id}`,
      kind: 'fiesta',
      title: f.title,
      sub: f.fecha,
      text: f.text,
      thumb: f.thumb,
      media: f.src,
      alt: f.alt ?? f.title,
      dato: f.dato,
      resumen: f.resumen,
      donde: f.donde,
      icono: f.icono,
      fecha: f.fecha,
      destacado: f.destacado,
      enlace: f.enlace,
    }))
  }
  if (sec.sabores?.length) {
    // Food keeps its authored order: the first item is the lead tile.
    return sec.sabores.map((s) => ({
      key: `sabor-${s.id}`,
      kind: 'sabor',
      title: s.title,
      sub: sec.title,
      text: s.text,
      thumb: s.thumb,
      media: s.src,
      alt: s.alt ?? s.title,
      credit: s.credit,
      resumen: s.resumen,
      donde: s.donde,
      icono: s.icono,
    }))
  }
  const lugares: Entry[] = sec.lugares.map((l) => {
    const place = PLACES[l.lugar]
    const title = place ? (lang === 'en' ? place.nombre_en : place.nombre_es) : l.lugar
    const image = l.foto ?? l.ilus
    return {
      key: `lugar-${l.lugar}`,
      kind: 'lugar',
      title,
      sub: sec.title,
      text: l.historia,
      thumb: image,
      media: image,
      alt: title,
      dato: l.dato,
      visita: l.visita,
      momento: l.momento,
      mapa: l.mapa ?? l.lugar,
    }
  })
  const detalles: Entry[] = sec.detalles.map((d) => ({
    key: `detalle-${d.id}`,
    kind: 'detalle',
    title: d.title,
    sub: d.place,
    text: d.text,
    thumb: d.thumb,
    media: d.src,
    alt: d.alt,
    credit: d.credit,
  }))
  const lead = lugares.findIndex((e) => e.thumb)
  if (lead >= 0) return [lugares[lead], ...lugares.filter((_, i) => i !== lead), ...detalles]
  return [...detalles.slice(0, 1), ...lugares, ...detalles.slice(1)]
}

/**
 * Mompox de cerca: one mosaic per section (churches, monuments, river,
 * crafts, festivals). Places without a photo become text tiles with their
 * fun fact. Every tile opens the same viewer, which walks through all sections.
 */
export default function DeCerca({ secciones }: { secciones: Seccion[] }) {
  const { labels, lang } = useApp()
  const l = labels.queVer
  const groups = useMemo(() => {
    let start = 0
    return secciones.map((sec) => {
      const entries = sectionEntries(sec, lang)
      const group = { sec, entries, start }
      start += entries.length
      return group
    })
  }, [secciones, lang])
  const items = useMemo(() => groups.flatMap((g) => g.entries), [groups])

  const [active, setActive] = useState<number | null>(null)
  const isOpen = active !== null
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const lastFocused = useRef<HTMLElement | null>(null)

  const close = useCallback(() => {
    setActive(null)
    // Opened from a link like #fiesta-corpus: drop the hash so the same link works again.
    if (items.some((e) => `#${e.key}` === window.location.hash)) {
      const { pathname, search } = window.location
      window.history.replaceState(window.history.state, '', pathname + search)
    }
  }, [items])

  // A link to #<tile key> (e.g. from the events calendar) opens that tile in the viewer.
  useEffect(() => {
    const openFromHash = () => {
      const i = items.findIndex((e) => `#${e.key}` === window.location.hash)
      if (i >= 0) setActive(i)
    }
    openFromHash()
    window.addEventListener('hashchange', openFromHash)
    return () => window.removeEventListener('hashchange', openFromHash)
  }, [items])
  const step = useCallback(
    (dir: 1 | -1) =>
      setActive((prev) => (prev === null ? prev : (prev + dir + items.length) % items.length)),
    [items.length],
  )

  useEffect(() => {
    if (!isOpen) return
    lastFocused.current = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    return () => lastFocused.current?.focus()
  }, [isOpen])

  useEffect(() => {
    if (active === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close()
        return
      }
      if (e.key === 'ArrowRight') {
        step(1)
        return
      }
      if (e.key === 'ArrowLeft') {
        step(-1)
        return
      }
      if (e.key === 'Tab') {
        const dialog = dialogRef.current
        if (!dialog) return
        const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const current = document.activeElement
        if (e.shiftKey && (current === first || !dialog.contains(current))) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && (current === last || !dialog.contains(current))) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, close, step])

  const current = active !== null ? items[active] : null

  return (
    <div className="detalles">
      {secciones.length > 1 ? (
        <nav className="detalles__indice" aria-label={l.indice}>
          {secciones.map((sec) => (
            <a key={sec.id} href={`#seccion-${sec.id}`}>
              {sec.title}
            </a>
          ))}
        </nav>
      ) : null}

      {groups.map(({ sec, entries, start }) => {
        let textTiles = 0
        return (
          <section
            key={sec.id}
            id={`seccion-${sec.id}`}
            className="detalles__seccion"
            aria-labelledby={`seccion-${sec.id}-title`}
          >
            <header className="detalles__intro">
              <h2 id={`seccion-${sec.id}-title`}>{sec.title}</h2>
              <p>{sec.text}</p>
            </header>
            <ul className="detalles__grid">
              {entries.map((entry, i) => {
                const kindLabel = entry.kind === 'lugar' ? l.lugarLabel : l.detalleLabel
                const tone = entry.thumb
                  ? entry.resumen
                    ? ' detalles__tile--resumen'
                    : ''
                  : entry.destacado
                    ? ' detalles__tile--texto detalles__tile--destacado'
                    : ` detalles__tile--texto detalles__tile--t${textTiles++ % 3}`
                const icono = !entry.thumb && entry.icono ? ICONOS[entry.icono] : null
                return (
                  <li key={entry.key} id={entry.key} className={i === 0 ? 'detalles__lead' : undefined}>
                    <button
                      type="button"
                      className={`detalles__tile${tone}`}
                      onClick={() => setActive(start + i)}
                      aria-label={`${l.abrir} ${entry.title}`}
                    >
                      {entry.thumb ? (
                        <img src={mediaUrl(entry.thumb)} alt="" loading="lazy" decoding="async" />
                      ) : null}
                      {icono ? (
                        <svg
                          className="detalles__icono"
                          viewBox="0 0 64 64"
                          aria-hidden="true"
                          focusable="false"
                        >
                          {icono}
                        </svg>
                      ) : null}
                      <span className="detalles__name">
                        {entry.kind === 'lugar' ? <small>{kindLabel}</small> : null}
                        {entry.fecha ? <small>{entry.fecha}</small> : null}
                        {entry.title}
                        {entry.thumb && entry.resumen ? (
                          <span className="detalles__resumen">{entry.resumen}</span>
                        ) : null}
                      </span>
                      {!entry.thumb && (entry.kind === 'fiesta' ? entry.resumen : (entry.dato ?? entry.resumen)) ? (
                        <span className="detalles__dato">
                          {entry.kind === 'fiesta' ? entry.resumen : (entry.dato ?? entry.resumen)}
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      {current && active !== null
        ? createPortal(
            <div
              className="detalles__visor"
              role="dialog"
              aria-modal="true"
              aria-label={l.visor.aria}
              ref={dialogRef}
              onClick={close}
            >
              <div
                className={`detalles__frame${current.media ? '' : ' detalles__frame--texto'}`}
                onClick={(e) => e.stopPropagation()}
              >
                {current.media ? (
                  <figure className="detalles__photo">
                    <img src={mediaUrl(current.media)} alt={current.alt} />
                  </figure>
                ) : null}
                <div className="detalles__info">
                  <p className="detalles__count">
                    {l.visor.contador
                      .replace('{n}', String(active + 1))
                      .replace('{total}', String(items.length))}
                  </p>
                  <h2>{current.title}</h2>
                  <p className="detalles__place">{current.sub}</p>
                  <p>{current.text}</p>
                  {current.dato ? (
                    <>
                      <h3 className="detalles__k">{l.datoLabel}</h3>
                      <p>{current.dato}</p>
                    </>
                  ) : null}
                  {current.visita ? (
                    <dl className="detalles__datos">
                      <div>
                        <dt>{l.visitaLabel}</dt>
                        <dd>{current.visita}</dd>
                      </div>
                      {current.momento ? (
                        <div>
                          <dt>{l.momentoLabel}</dt>
                          <dd>{current.momento}</dd>
                        </div>
                      ) : null}
                    </dl>
                  ) : null}
                  {current.kind === 'fiesta' ? (
                    <dl className="detalles__datos">
                      <div>
                        <dt>{labels.eventos.fiestas.dondeLabel}</dt>
                        <dd>{current.donde}</dd>
                      </div>
                    </dl>
                  ) : null}
                  {current.donde && current.kind !== 'fiesta' ? (
                    <dl className="detalles__datos">
                      <div>
                        <dt>{l.dondeLabel}</dt>
                        <dd>{current.donde}</dd>
                      </div>
                    </dl>
                  ) : null}
                  {current.enlace ? (
                    <Link to={current.enlace.to} className="detalles__mapa">
                      {current.enlace.label} <Flecha />
                    </Link>
                  ) : null}
                  {current.kind === 'sabor' ? (
                    <Link to="/mapa?categoria=restaurantes" className="detalles__mapa">
                      {l.verRestaurantes} <Flecha />
                    </Link>
                  ) : null}
                  {current.mapa ? (
                    <Link to={`/mapa?lugar=${current.mapa}`} className="detalles__mapa">
                      {l.verMapa} <Flecha />
                    </Link>
                  ) : null}
                  {current.credit ? <p className="detalles__credit">{current.credit}</p> : null}
                  <div className="detalles__nav">
                    <button type="button" aria-label={l.visor.anterior} onClick={() => step(-1)}>
                      <Flecha dir="izq" plano />
                    </button>
                    <button type="button" aria-label={l.visor.siguiente} onClick={() => step(1)}>
                      <Flecha plano />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="detalles__close"
                  aria-label={l.visor.cerrar}
                  ref={closeRef}
                  onClick={close}
                >
                  ×
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
