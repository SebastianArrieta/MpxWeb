import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { NavLink } from './LocaleLink'
import { localizePath, stripLocale } from '../i18n/locale'
import { useApp } from '../context/AppContext'
import { mediaUrl } from '../helpers/mediaUrl'
import VisitCounter from './VisitCounter'

export default function Header() {
  const { lang, labels } = useApp()
  const { pathname, search, hash } = useLocation()
  const otherLang = lang === 'es' ? 'en' : 'es'
  // Enlace real (no solo un botón) para que buscadores encuentren la otra versión.
  const otherLangHref = localizePath(stripLocale(pathname), otherLang) + search + hash
  const [navOpen, setNavOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const headerRef = useRef<HTMLElement | null>(null)
  const navRef = useRef<HTMLElement | null>(null)

  const closeDetails = useCallback(() => {
    navRef.current?.querySelectorAll('details[open]').forEach((item) => item.removeAttribute('open'))
  }, [])

  const closeNav = useCallback(() => {
    setNavOpen(false)
    closeDetails()
  }, [closeDetails])

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Cierra menús abiertos al cambiar de ruta.
  useEffect(() => {
    closeNav()
  }, [pathname, closeNav])

  // Cierra desplegables al hacer clic fuera de la navegación o al pulsar Escape.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (navRef.current && !navRef.current.contains(target)) {
        closeDetails()
      }
      if (headerRef.current && !headerRef.current.contains(target)) {
        setNavOpen(false)
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const openDetails = navRef.current?.querySelector<HTMLDetailsElement>('details[open]')
      if (openDetails) {
        const activeInside = openDetails.contains(document.activeElement)
        closeDetails()
        if (activeInside) {
          openDetails.querySelector<HTMLElement>('summary')?.focus()
        }
      }
      setNavOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [closeDetails])

  // Solo permite un grupo <details> abierto a la vez.
  const handleGroupToggle = (event: SyntheticEvent<HTMLDetailsElement>) => {
    const current = event.currentTarget
    if (!current.open) return
    navRef.current?.querySelectorAll('details[open]').forEach((item) => {
      if (item !== current) item.removeAttribute('open')
    })
  }

  // One group per visitor question: what is there (all year), when to come
  // (dated events), and how to organize the trip.
  const groups = [
    {
      label: labels.nav.descubre,
      items: [
        { to: '/que-ver', label: labels.nav.queVer },
        { to: '/historia', label: labels.nav.historia },
        { to: '/tours', label: labels.nav.tours },
        { to: '/cruceros', label: labels.nav.cruceros },
      ],
    },
    {
      label: labels.nav.eventos,
      items: [
        { to: '/eventos', label: labels.nav.calendario },
        { to: '/semana-santa', label: labels.nav.semanaSanta },
        { to: '/festival-jazz', label: labels.nav.festivalJazz },
        { to: '/carreras', label: labels.nav.carreras },
        { to: '/mompox-midnight', label: labels.nav.midnight },
      ],
    },
    {
      label: labels.nav.planea,
      items: [
        { to: '/como-llegar', label: labels.nav.comoLlegar },
        { to: '/guia-practica', label: labels.nav.guiaPractica },
        { to: '/itinerarios', label: labels.nav.itinerarios },
      ],
    },
  ]

  return (
    <header ref={headerRef} className={`site-header${isScrolled ? ' is-scrolled' : ''}`}>
      <div className="site-header__inner">
        <NavLink to="/" className="site-logo" end onClick={closeNav}>
          <img
            className="site-logo__shield"
            src={mediaUrl('media/escudo-mompox.webp')}
            alt=""
            aria-hidden="true"
            width="220"
            height="202"
          />
          <span className="site-logo__copy">
            <span className="site-logo__name">Mompox<span aria-hidden="true">.</span></span>
            <span className="site-logo__country">Colombia</span>
          </span>
        </NavLink>

        <nav
          id="primary-navigation"
          ref={navRef}
          className={`site-nav${navOpen ? ' is-open' : ''}`}
          aria-label={labels.nav.principal}
        >
          {groups.map((group) => (
            <details key={group.label} className="site-nav-group" onToggle={handleGroupToggle}>
              <summary>{group.label}</summary>
              <div className="site-nav-group__menu">
                {group.items.map((item) => (
                  <NavLink key={item.to} to={item.to} onClick={closeNav}>
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </details>
          ))}
          <NavLink to="/mapa" onClick={closeNav} className="site-nav__map-link">
            {labels.nav.mapa}
          </NavLink>
        </nav>

        <div className="site-header__tools">
          <RouterLink
            to={otherLangHref}
            className="lang-toggle"
            hrefLang={otherLang}
            aria-label={labels.idioma.aria}
            onClick={closeNav}
          >
            <span className={lang === 'es' ? 'is-on' : ''}>{labels.idioma.es}</span>
            <span className="lang-toggle__sep" aria-hidden="true">|</span>
            <span className={lang === 'en' ? 'is-on' : ''}>{labels.idioma.en}</span>
          </RouterLink>

          <button
            type="button"
            className={`site-nav__toggle${navOpen ? ' is-open' : ''}`}
            aria-expanded={navOpen}
            aria-controls="primary-navigation"
            aria-label={navOpen ? labels.nav.cerrarMenu : labels.nav.abrirMenu}
            onClick={() => setNavOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>

          <VisitCounter className="visit-counter--header" />
        </div>
      </div>
    </header>
  )
}
