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
import marchasData from '../../content/marchas.json'

/**
 * Reproductor global de marchas.
 *
 * El audio vive en SoundCloud: se usa su Widget API (un iframe oculto que se
 * controla desde aquí) con una interfaz propia. Nada de SoundCloud se carga
 * hasta que alguien presiona reproducir. Como el proveedor envuelve toda la
 * app, la música sigue sonando al cambiar de página.
 * Docs: https://developers.soundcloud.com/docs/api/html5-widget
 */

export type Track = (typeof marchasData.tracks)[number]
export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'blocked' | 'error'

type SCWidget = {
  bind: (event: string, cb: (e?: { currentPosition?: number; relativePosition?: number }) => void) => void
  load: (url: string, options: { auto_play?: boolean; callback?: () => void; visual?: boolean }) => void
  play: () => void
  pause: () => void
  seekTo: (ms: number) => void
  getDuration: (cb: (ms: number) => void) => void
}
type SCGlobal = {
  Widget: ((iframe: HTMLIFrameElement) => SCWidget) & {
    Events: Record<'READY' | 'PLAY' | 'PAUSE' | 'FINISH' | 'PLAY_PROGRESS' | 'ERROR', string>
  }
}

const API_SRC = 'https://w.soundcloud.com/player/api.js'
const WIDGET_PARAMS = 'auto_play=true&visual=false&show_artwork=false&show_comments=false&show_user=true&hide_related=true&show_reposts=false&show_teaser=false&buying=false&sharing=false&download=false&color=%23cd8711'

export const TRACKS: Track[] = marchasData.tracks
export const CUENTAS = marchasData.meta.cuentas

function widgetSrc(track: Track) {
  return `https://w.soundcloud.com/player/?url=${encodeURIComponent(track.url)}&${WIDGET_PARAMS}`
}

let apiPromise: Promise<SCGlobal> | null = null
function loadApi(): Promise<SCGlobal> {
  const w = window as unknown as { SC?: SCGlobal }
  if (w.SC?.Widget) return Promise.resolve(w.SC)
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = API_SRC
      script.async = true
      script.onload = () => (w.SC ? resolve(w.SC) : reject(new Error('SC no disponible')))
      script.onerror = () => {
        apiPromise = null
        reject(new Error('No se pudo cargar SoundCloud'))
      }
      document.head.appendChild(script)
    })
  }
  return apiPromise
}

type MarchasState = {
  track: Track | null
  queue: Track[]
  status: PlayerStatus
  position: number // ms
  duration: number // ms
  /** Reproduce una pista; `queue` define el orden para anterior/siguiente. */
  playTrack: (track: Track, queue?: Track[]) => void
  toggle: () => void
  next: () => void
  prev: () => void
  seek: (ms: number) => void
  close: () => void
  /** Contenedor donde se monta el iframe de SoundCloud (lo pone el mini reproductor). */
  setHost: (el: HTMLDivElement | null) => void
}

const MarchasContext = createContext<MarchasState | null>(null)

export function MarchasProvider({ children }: { children: ReactNode }) {
  const [track, setTrack] = useState<Track | null>(null)
  const [queue, setQueue] = useState<Track[]>([])
  const [status, setStatus] = useState<PlayerStatus>('idle')
  const [position, setPosition] = useState(0)
  const [duration, setDuration] = useState(0)

  const hostRef = useRef<HTMLDivElement | null>(null)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const widgetRef = useRef<SCWidget | null>(null)
  const queueRef = useRef<Track[]>([])
  const trackRef = useRef<Track | null>(null)
  const blockTimer = useRef<number | undefined>(undefined)
  const advanceRef = useRef<(dir: 1 | -1) => void>(() => {})

  const playable = (list: Track[]) => list.filter((t) => t.embebible)

  /** Si el navegador no deja arrancar el audio, se muestra el widget real. */
  const armBlockedCheck = () => {
    window.clearTimeout(blockTimer.current)
    blockTimer.current = window.setTimeout(() => {
      setStatus((s) => (s === 'loading' ? 'blocked' : s))
    }, 4000)
  }

  const start = useCallback(async (t: Track) => {
    trackRef.current = t
    setTrack(t)
    setPosition(0)
    setDuration(t.duracion * 1000)
    setStatus('loading')
    armBlockedCheck()

    let SC: SCGlobal
    try {
      SC = await loadApi()
    } catch {
      setStatus('error')
      return
    }

    // Primera vez: se crea el iframe y se conectan los eventos.
    if (!widgetRef.current) {
      const iframe = document.createElement('iframe')
      iframe.title = 'SoundCloud'
      iframe.allow = 'autoplay'
      iframe.src = widgetSrc(t)
      iframe.className = 'marchas-iframe'
      ;(hostRef.current ?? document.body).appendChild(iframe)
      iframeRef.current = iframe
      const widget = SC.Widget(iframe)
      widgetRef.current = widget
      const E = SC.Widget.Events
      widget.bind(E.READY, () => {
        widget.getDuration((ms) => ms && setDuration(ms))
        widget.play()
      })
      widget.bind(E.PLAY, () => {
        window.clearTimeout(blockTimer.current)
        setStatus('playing')
        widget.getDuration((ms) => ms && setDuration(ms))
      })
      widget.bind(E.PAUSE, () => setStatus((s) => (s === 'loading' ? s : 'paused')))
      widget.bind(E.PLAY_PROGRESS, (e) => setPosition(e?.currentPosition ?? 0))
      widget.bind(E.FINISH, () => advanceRef.current(1))
      widget.bind(E.ERROR, () => setStatus('error'))
      return
    }

    // Siguientes pistas: se reutiliza el mismo widget.
    widgetRef.current.load(t.url, {
      auto_play: true,
      visual: false,
      callback: () => {
        widgetRef.current?.getDuration((ms) => ms && setDuration(ms))
        widgetRef.current?.play()
      },
    })
  }, [])

  const playTrack = useCallback(
    (t: Track, list?: Track[]) => {
      if (!t.embebible) return
      const base = list ?? (queueRef.current.length ? queueRef.current : TRACKS)
      const q = playable(base)
      queueRef.current = q
      setQueue(q)
      if (trackRef.current?.id === t.id && widgetRef.current) {
        widgetRef.current.play()
        return
      }
      void start(t)
    },
    [start],
  )

  const advance = useCallback(
    (dir: 1 | -1) => {
      const q = queueRef.current
      const current = trackRef.current
      if (!q.length || !current) return
      const i = q.findIndex((x) => x.id === current.id)
      const nextTrack = q[(i + dir + q.length) % q.length]
      void start(nextTrack)
    },
    [start],
  )
  advanceRef.current = advance

  const toggle = useCallback(() => {
    const w = widgetRef.current
    if (!w || !trackRef.current) return
    if (status === 'playing') w.pause()
    else {
      setStatus((s) => (s === 'paused' ? 'loading' : s))
      armBlockedCheck()
      w.play()
    }
  }, [status])

  const seek = useCallback((ms: number) => {
    widgetRef.current?.seekTo(ms)
    setPosition(ms)
  }, [])

  const close = useCallback(() => {
    widgetRef.current?.pause()
    window.clearTimeout(blockTimer.current)
    trackRef.current = null
    setTrack(null)
    setStatus('idle')
    setPosition(0)
  }, [])

  const setHost = useCallback((el: HTMLDivElement | null) => {
    hostRef.current = el
    // Si el iframe ya existe (p. ej. tras volver a montar el host), se mueve.
    if (el && iframeRef.current && iframeRef.current.parentElement !== el) {
      el.appendChild(iframeRef.current)
    }
  }, [])

  // Atajo de medios del sistema (teclas multimedia, pantalla de bloqueo).
  useEffect(() => {
    if (!('mediaSession' in navigator) || !track) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.titulo,
      artist: CUENTAS[track.cuenta as keyof typeof CUENTAS]?.nombre ?? 'Mompox',
      album: 'Mompox Mágico',
    })
    navigator.mediaSession.setActionHandler('nexttrack', () => advanceRef.current(1))
    navigator.mediaSession.setActionHandler('previoustrack', () => advanceRef.current(-1))
  }, [track])

  useEffect(() => () => window.clearTimeout(blockTimer.current), [])

  const value = useMemo<MarchasState>(
    () => ({
      track,
      queue,
      status,
      position,
      duration,
      playTrack,
      toggle,
      next: () => advance(1),
      prev: () => advance(-1),
      seek,
      close,
      setHost,
    }),
    [track, queue, status, position, duration, playTrack, toggle, advance, seek, close, setHost],
  )

  return <MarchasContext.Provider value={value}>{children}</MarchasContext.Provider>
}

export function useMarchas() {
  const ctx = useContext(MarchasContext)
  if (!ctx) throw new Error('useMarchas debe usarse dentro de <MarchasProvider>')
  return ctx
}

export function formatTime(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
