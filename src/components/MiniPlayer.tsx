import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { formatTime, useMarchas } from '../context/MarchasContext'
import { Link } from './LocaleLink'
import Vela from './Vela'

/**
 * Barra flotante que acompaña al visitante por todo el sitio mientras suena
 * una marcha. También aloja el iframe de SoundCloud (oculto salvo que el
 * navegador exija tocarlo para permitir el audio).
 */
export default function MiniPlayer() {
  const { labels } = useApp()
  const l = labels.marchas
  const { track, status, position, duration, toggle, next, close, setHost } = useMarchas()
  const playing = status === 'playing'
  const visible = Boolean(track)
  const progress = duration ? position / duration : 0
  const { pathname } = useLocation()
  // Si la sección de marchas está a la vista, la barra sobra: se oculta.
  const [docked, setDocked] = useState(false)
  useEffect(() => {
    setDocked(false)
    const section = document.getElementById('marchas')
    if (!section || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([entry]) => setDocked(entry.isIntersecting), { threshold: 0.15 })
    io.observe(section)
    return () => io.disconnect()
  }, [pathname])

  return (
    <div className={`mini-player${visible ? ' is-visible' : ''}${docked && status !== 'blocked' ? ' is-docked' : ''}${status === 'blocked' ? ' is-blocked' : ''}`} aria-hidden={!visible}>
      {visible && track ? (
        <div className="mini-player__bar" role="region" aria-label={l.title}>
          <span className="mini-player__vela">
            <Vela progress={progress} lit={playing || status === 'loading'} smoke={status === 'paused'} size="sm" />
          </span>
          <div className="mini-player__info">
            <p className="mini-player__title">{track.titulo}</p>
            <p className="mini-player__time">
              {status === 'loading' ? l.cargando : `${formatTime(position)} / ${formatTime(duration)}`}
              {' · '}
              <Link to="/semana-santa#marchas">{l.irAMarchas}</Link>
            </p>
          </div>
          <button type="button" className="mini-player__btn mini-player__btn--main" onClick={toggle} aria-label={playing ? l.pause : l.play}>
            {playing ? (
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            )}
          </button>
          <button type="button" className="mini-player__btn" onClick={next} aria-label={l.next}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5v14l11-7z" /></svg>
          </button>
          <button type="button" className="mini-player__btn" onClick={close} aria-label={l.close}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6 10.6 12 5 6.4z" /></svg>
          </button>
          <span className="mini-player__line" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
        </div>
      ) : null}
      {status === 'blocked' ? <p className="mini-player__notice">{l.bloqueado}</p> : null}
      {/* Aquí se monta el iframe de SoundCloud */}
      <div className="mini-player__host" ref={setHost} />
    </div>
  )
}
