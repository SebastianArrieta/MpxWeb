import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { langFromPath, localizePath, stripLocale } from '../i18n/locale'
import esLabels from '../../content/es/labels.json'

export type Audience = 'visitante' | 'momposino'
export type Lang = 'es' | 'en'
export type ContentLabels = typeof esLabels

const AUDIENCE_KEY = 'mpx-audience'

// Spanish ships in the main bundle; English (~145 KB) is its own chunk, loaded
// only when someone visits /en. Typing the result as ContentLabels keeps the
// compile-time check that the English file has the same shape as the Spanish.
const loadEnLabels = (): Promise<ContentLabels> =>
  import('../../content/en/labels.json').then((m) => m.default)

interface AppContextValue {
  audience: Audience | null
  setAudience: (a: Audience) => void
  resetAudience: () => void
  lang: Lang
  toggleLang: () => void
  hasChosenAudience: boolean
  visitCount: number
  labels: ContentLabels
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [audience, setAudienceState] = useState<Audience | null>(() => {
    const stored = localStorage.getItem(AUDIENCE_KEY)
    if (stored === 'visitante' || stored === 'momposino') return stored
    return null
  })
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  // El idioma lo decide la URL (/en/... = inglés).
  const lang = langFromPath(pathname)
  const [enLabels, setEnLabels] = useState<ContentLabels | null>(null)
  const initialLang = useRef(lang)

  useEffect(() => {
    if (lang !== 'en' || enLabels) return
    let cancelled = false
    loadEnLabels()
      // If the chunk fails (offline, stale deploy), Spanish beats a blank page.
      .catch(() => esLabels)
      .then((loaded) => {
        if (!cancelled) setEnLabels(loaded)
      })
    return () => {
      cancelled = true
    }
  }, [lang, enLabels])

  // While English loads: a first visit to /en renders nothing (no Spanish
  // flash); switching from Spanish keeps the Spanish labels for that moment, so
  // the app (and any march playing in MiniPlayer) never unmounts.
  const labels: ContentLabels | null =
    lang === 'es' ? esLabels : (enLabels ?? (initialLang.current === 'en' ? null : esLabels))

  useEffect(() => {
    document.documentElement.setAttribute('data-lang', lang)
    document.documentElement.setAttribute('lang', lang)
  }, [lang])

  useEffect(() => {
    if (audience) {
      document.documentElement.setAttribute('data-audience', audience)
    } else {
      document.documentElement.removeAttribute('data-audience')
    }
  }, [audience])

  const setAudience = useCallback((a: Audience) => {
    localStorage.setItem(AUDIENCE_KEY, a)
    setAudienceState(a)
  }, [])

  const resetAudience = useCallback(() => {
    localStorage.removeItem(AUDIENCE_KEY)
    setAudienceState(null)
  }, [])

  const toggleLang = useCallback(() => {
    const next: Lang = lang === 'es' ? 'en' : 'es'
    navigate(localizePath(stripLocale(pathname), next) + search + hash)
  }, [lang, pathname, search, hash, navigate])

  const value = useMemo(
    () => ({
      audience,
      setAudience,
      resetAudience,
      lang,
      toggleLang,
      hasChosenAudience: audience !== null,
      visitCount: 0,
      labels: labels ?? esLabels,
    }),
    [audience, setAudience, resetAudience, lang, toggleLang, labels],
  )

  if (!labels) return null

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider')
  return ctx
}