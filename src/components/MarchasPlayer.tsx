import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { useApp } from '../context/AppContext'
import { CUENTAS, TRACKS, formatTime, useMarchas, type Track } from '../context/MarchasContext'
import Vela from './Vela'
import Flecha from './Flecha'

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV']

type Tab = 'marcha' | 'musica'

/** Tracks shown before the visitor asks for the whole list. */
const VISIBLES = 6

/** Sección "Escucha las marchas" de la página de Semana Santa. */
export default function MarchasPlayer() {
  const { labels, lang } = useApp()
  const l = labels.marchas
  const { track, status, position, duration, playTrack, toggle, next, prev, seek } = useMarchas()
  const [tab, setTab] = useState<Tab>('marcha')
  const [todas, setTodas] = useState(false)
  const listRef = useRef<HTMLOListElement>(null)

  const lists = useMemo(
    () => ({
      marcha: TRACKS.filter((t) => t.tipo === 'marcha' || t.tipo === 'toque'),
      musica: TRACKS.filter((t) => t.tipo === 'musica'),
    }),
    [],
  )
  const list = lists[tab]
  const visibles = todas ? list : list.slice(0, VISIBLES)
  const playing = status === 'playing'
  const busy = status === 'loading'
  const progress = track && duration ? position / duration : 0
  const featured = track ?? lists.marcha[0]

  const onMain = () => {
    if (!track) playTrack(lists.marcha[0], lists.marcha)
    else toggle()
  }

  const cuentas = Object.values(CUENTAS)

  return (
    <section className="marchas" id="marchas" aria-labelledby="marchas-title">
      <div className="marchas__inner">
        <header className="marchas__head">
          <p className="page-header__eyebrow">{l.eyebrow}</p>
          <h2 id="marchas-title">{l.title}</h2>
          <p className="marchas__intro">{l.intro}</p>
        </header>

        <div className="marchas__stage">
          <button
            type="button"
            className="marchas__candle"
            onClick={onMain}
            aria-label={playing ? l.pause : l.encender}
            aria-pressed={playing}
          >
            <Vela progress={progress} lit={playing || busy} smoke={status === 'paused'} />
            <span className="marchas__candle-hint" aria-hidden="true">
              {playing ? '' : l.encender}
            </span>
          </button>

          <div className="marchas__now" aria-live="polite">
            <p className="marchas__state">
              <span className={`marchas__dot${playing ? ' is-on' : ''}`} aria-hidden="true" />
              {busy ? l.cargando : playing ? l.enVivo : track ? l.pausado : l.listo}
            </p>
            <h3 className="marchas__title">{featured.titulo}</h3>
            <p className="marchas__meta">
              {[featured.anio, featured.nota, CUENTAS[featured.cuenta as keyof typeof CUENTAS]?.nombre]
                .filter(Boolean)
                .join(' · ')}
            </p>

            <div className="marchas__progress">
              <span>{formatTime(track ? position : 0)}</span>
              <input
                type="range"
                min={0}
                max={Math.max(1, duration || featured.duracion * 1000)}
                step={1000}
                value={track ? position : 0}
                onChange={(e) => seek(Number(e.target.value))}
                disabled={!track || busy}
                aria-label={l.seek}
                aria-valuetext={`${formatTime(position)} / ${formatTime(duration)}`}
                style={{ '--marchas-progress': `${Math.round(progress * 1000) / 10}%` } as CSSProperties}
              />
              <span>{formatTime(track ? duration : featured.duracion * 1000)}</span>
            </div>

            <div className="marchas__controls">
              <button type="button" onClick={prev} disabled={!track} aria-label={l.prev}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z" /></svg>
              </button>
              <button type="button" className="marchas__play" onClick={onMain} aria-label={playing ? l.pause : l.play}>
                {playing ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                )}
              </button>
              <button type="button" onClick={next} disabled={!track} aria-label={l.next}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5v14l11-7z" /></svg>
              </button>
              <a className="marchas__sc" href={featured.url} target="_blank" rel="noreferrer">
                {l.abrirSoundcloud} <Flecha dir="ext" />
              </a>
            </div>
            {status === 'blocked' ? <p className="marchas__notice">{l.bloqueado}</p> : null}
            {status === 'error' ? <p className="marchas__notice">{l.error}</p> : null}
          </div>
        </div>

        <div className="marchas__list-wrap">
          <div className="marchas__tabs" role="tablist" aria-label={l.repertorio}>
            {(['marcha', 'musica'] as Tab[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`marchas-tab-${key}`}
                aria-selected={tab === key}
                aria-controls="marchas-panel"
                className={tab === key ? 'is-active' : ''}
                onClick={() => {
                  setTab(key)
                  setTodas(false)
                }}
              >
                {l.tabs[key]} <span>{lists[key].length}</span>
              </button>
            ))}
          </div>

          <ol ref={listRef} className="marchas__list" id="marchas-panel" role="tabpanel" aria-labelledby={`marchas-tab-${tab}`}>
            {visibles.map((t: Track, i) => {
              const current = track?.id === t.id
              return (
                <li key={t.id} className={`marchas__item${current ? ' is-current' : ''}${t.embebible ? '' : ' is-external'}`}>
                  {t.embebible ? (
                    <button
                      type="button"
                      onClick={() => (current ? toggle() : playTrack(t, list))}
                      aria-label={`${current && playing ? l.pause : l.play}: ${t.titulo}`}
                      aria-current={current ? 'true' : undefined}
                    >
                      <span className="marchas__num">{ROMANOS[i] ?? i + 1}</span>
                      <span className="marchas__flame" aria-hidden="true" />
                      <span className="marchas__name">
                        {t.titulo}
                        {t.tipo === 'toque' ? <em> · {l.toque}</em> : null}
                        {t.nota ? <em> · {t.nota}</em> : null}
                      </span>
                      <span className="marchas__year">{t.anio ?? ''}</span>
                      <span className="marchas__dur">{formatTime(t.duracion * 1000)}</span>
                    </button>
                  ) : (
                    <a href={t.url} target="_blank" rel="noreferrer">
                      <span className="marchas__num">{ROMANOS[i] ?? i + 1}</span>
                      <span className="marchas__flame" aria-hidden="true" />
                      <span className="marchas__name">
                        {t.titulo} <em>· {l.soloSoundcloud} <Flecha dir="ext" /></em>
                      </span>
                      <span className="marchas__year">{t.anio ?? ''}</span>
                      <span className="marchas__dur">{formatTime(t.duracion * 1000)}</span>
                    </a>
                  )}
                </li>
              )
            })}
          </ol>

          {list.length > VISIBLES && (
            <button
              type="button"
              className="marchas__more"
              aria-expanded={todas}
              aria-controls="marchas-panel"
              onClick={() => {
                // Collapsing removes rows above the button: bring the list back into view.
                if (todas) listRef.current?.scrollIntoView({ block: 'center' })
                setTodas(!todas)
              }}
            >
              {todas ? l.verMenos : l.verTodas.replace('{n}', String(list.length))}
            </button>
          )}

          <p className="marchas__credit">
            {l.credito.split('{cuentas}')[0]}
            {cuentas.map((c, i) => (
              <span key={c.url}>
                {i > 0 ? (lang === 'en' ? ' and ' : ' y ') : ''}
                <a href={c.url} target="_blank" rel="noreferrer">{c.nombre}</a>
              </span>
            ))}
            {l.credito.split('{cuentas}')[1]} {l.privacidad}
          </p>
        </div>
      </div>
    </section>
  )
}
