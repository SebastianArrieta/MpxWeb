import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { mediaUrl } from '../helpers/mediaUrl'
import { useApp } from '../context/AppContext'

export type GalleryItem = {
  id: string
  title: string
  place: string
  text: string
  thumb: string
  src: string
  alt: string
  credit: string
}

export type GalleryGroup = {
  id: string
  tone: string
  title: string
  text: string
  detalles: GalleryItem[]
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

/**
 * Details grouped by time of year, one band per group. Each detail opens the
 * full photo with its place and story; the viewer walks through every group.
 */
export default function Gallery({ groups }: { groups: GalleryGroup[] }) {
  const items = groups.flatMap((g) => g.detalles)
  const { labels } = useApp()
  const { visor, abrir } = labels.galeriaPagina
  const [active, setActive] = useState<number | null>(null)
  const isOpen = active !== null
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const lastFocused = useRef<HTMLElement | null>(null)

  const close = useCallback(() => setActive(null), [])
  const step = useCallback(
    (dir: 1 | -1) =>
      setActive((prev) => {
        if (prev === null) return prev
        return (prev + dir + items.length) % items.length
      }),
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

  if (items.length === 0) return null
  const current = active !== null ? items[active] : null

  return (
    <div className="detalles">
      {groups.map((group) => {
        const offset = items.indexOf(group.detalles[0])
        return (
          <section
            key={group.id}
            className={`detalles__grupo detalles__grupo--${group.tone}`}
            aria-labelledby={`grupo-${group.id}`}
          >
            <div className="detalles__intro">
              <h2 id={`grupo-${group.id}`}>{group.title}</h2>
              <p>{group.text}</p>
            </div>
            <ul className="detalles__grid">
              {group.detalles.map((item, i) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="detalles__tile"
                    onClick={() => setActive(offset + i)}
                    aria-label={`${abrir} ${item.title} · ${item.place}`}
                  >
                    <img src={mediaUrl(item.thumb)} alt="" loading="lazy" decoding="async" />
                    <span className="detalles__name">{item.title}</span>
                  </button>
                </li>
              ))}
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
              aria-label={visor.aria}
              ref={dialogRef}
              onClick={close}
            >
              <div className="detalles__frame" onClick={(e) => e.stopPropagation()}>
                <figure className="detalles__photo">
                  <img src={mediaUrl(current.src)} alt={current.alt} />
                </figure>
                <div className="detalles__info">
                  <p className="detalles__count">
                    {visor.contador
                      .replace('{n}', String(active + 1))
                      .replace('{total}', String(items.length))}
                  </p>
                  <h2>{current.title}</h2>
                  <p className="detalles__place">{current.place}</p>
                  <p>{current.text}</p>
                  {current.credit ? <p className="detalles__credit">{current.credit}</p> : null}
                  <div className="detalles__nav">
                    <button type="button" aria-label={visor.anterior} onClick={() => step(-1)}>
                      ←
                    </button>
                    <button type="button" aria-label={visor.siguiente} onClick={() => step(1)}>
                      →
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="detalles__close"
                  aria-label={visor.cerrar}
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
