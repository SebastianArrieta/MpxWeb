import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'

/* Índice fijo de la página de Semana Santa: queda bajo el encabezado y marca
   la sección que se está leyendo. En celular se desliza de lado. */
export default function SemanaSantaIndice() {
  const { labels } = useApp()
  const { aria, items } = labels.semanaSanta.indice
  const [activa, setActiva] = useState('')
  const lista = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const visibles = new Set<string>()
    // Only the band just above the middle of the screen counts as "being read"
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? visibles.add(e.target.id) : visibles.delete(e.target.id)))
        setActiva(items.find((i) => visibles.has(i.id))?.id ?? '')
      },
      { rootMargin: '-40% 0px -55% 0px' },
    )
    items.forEach((i) => {
      const seccion = document.getElementById(i.id)
      if (seccion) observer.observe(seccion)
    })
    return () => observer.disconnect()
  }, [items])

  // Keep the active entry visible in the strip, without moving the page
  useEffect(() => {
    const ul = lista.current
    const enlace = ul?.querySelector<HTMLElement>('[aria-current]')
    if (!ul || !enlace || ul.scrollWidth <= ul.clientWidth) return
    ul.scrollTo({ left: enlace.offsetLeft - (ul.clientWidth - enlace.offsetWidth) / 2 })
  }, [activa])

  return (
    <nav className="ss-indice" aria-label={aria}>
      <ul ref={lista}>
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} aria-current={activa === i.id ? 'location' : undefined}>
              {i.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
