import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { stripLocale } from '../i18n/locale'

export default function ScrollToTop() {
  const { pathname: rawPathname, hash } = useLocation()
  // Cambiar de idioma (/mapa <-> /en/mapa) no es cambiar de página: no sube.
  const pathname = stripLocale(rawPathname)

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }

    const id = decodeURIComponent(hash.slice(1))
    let cancelled = false
    let retry = 0
    let scrolledTop = false
    let found = false
    // Pages are lazy chunks (App.tsx): on a first visit the target only exists
    // once the chunk arrives, so keep looking for a while before giving up.
    const deadline = performance.now() + 4000

    const scrollToHash = () => {
      if (cancelled) return
      const el = document.getElementById(id)
      if (el) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
        // One more pass 80 ms later corrects for layout that settles after render.
        if (!found) {
          found = true
          retry = window.setTimeout(scrollToHash, 80)
        }
        return
      }
      // Start from the top while waiting, but only once, so a missing anchor
      // never fights the visitor's own scrolling.
      if (!scrolledTop) {
        window.scrollTo(0, 0)
        scrolledTop = true
      }
      if (performance.now() < deadline) retry = window.setTimeout(scrollToHash, 100)
    }

    const frame = window.requestAnimationFrame(scrollToHash)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frame)
      window.clearTimeout(retry)
    }
  }, [pathname, hash])

  return null
}
