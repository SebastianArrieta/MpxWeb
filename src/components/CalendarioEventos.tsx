import { useMemo, useRef, useState } from 'react'
import { Link } from './LocaleLink'
import { useApp } from '../context/AppContext'
import Flecha from './Flecha'
import {
  dayNumber,
  icsHref,
  occurrencesInMonth,
  today,
  upcoming,
  type Dia,
  type EventoCalendario,
  type Ocurrencia,
  type Proximo,
} from '../helpers/calendario'
import '../styles/eventos-calendario.css'

type Vista = { y: number; m: number }

const MAX_PROXIMOS = 5

const fill = (tpl: string, vars: Record<string, string | number>) =>
  Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), tpl)

const sameDay = (a: Dia, b: Dia) => dayNumber(a) === dayNumber(b)

/**
 * Monthly events calendar: a month grid with multi-day events drawn as bars,
 * plus the list of upcoming events. Holy Week dates are derived from Easter,
 * so the calendar keeps working every year without editing.
 */
export default function CalendarioEventos() {
  const { labels } = useApp()
  const l = labels.eventos.calendario
  const fiestas = labels.eventos.fiestas.items
  /* Title and text come from the festival in the mosaic below, so both
     lists say the same thing; the calendar only adds the dates. */
  const events = useMemo(
    () =>
      (l.eventos as Partial<EventoCalendario>[]).map((e) => {
        const f = fiestas.find((x) => x.id === e.fiesta)
        return { ...e, title: e.title ?? f?.title ?? e.id, texto: e.texto ?? f?.resumen ?? '' } as EventoCalendario
      }),
    [l.eventos, fiestas],
  )
  const hoy = useMemo(today, [])
  const proximos = useMemo(() => upcoming(events, hoy).slice(0, MAX_PROXIMOS), [events, hoy])

  const [vista, setVista] = useState<Vista>(() => {
    if (occurrencesInMonth(events, hoy.y, hoy.m).length) return { y: hoy.y, m: hoy.m }
    const next = proximos.find((p) => p.tipo === 'fecha')
    return next && next.tipo === 'fecha'
      ? { y: next.ocurrencia.desde.y, m: next.ocurrencia.desde.m }
      : { y: hoy.y, m: hoy.m }
  })
  const calRef = useRef<HTMLDivElement | null>(null)

  const mover = (delta: number) =>
    setVista(({ y, m }) => {
      const t = new Date(y, m + delta, 1)
      return { y: t.getFullYear(), m: t.getMonth() }
    })

  const irA = (y: number, m: number) => {
    setVista({ y, m })
    const box = calRef.current
    if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const ocurrencias = useMemo(() => occurrencesInMonth(events, vista.y, vista.m), [events, vista])
  const celdas = useMemo(() => {
    const start = (new Date(vista.y, vista.m, 1).getDay() + 6) % 7
    const days = new Date(vista.y, vista.m + 1, 0).getDate()
    const total = Math.ceil((start + days) / 7) * 7
    return Array.from({ length: total }, (_, i) => {
      const dia: Dia = { y: vista.y, m: vista.m, d: i - start + 1 }
      const real = new Date(dia.y, dia.m, dia.d)
      return {
        dia: { y: real.getFullYear(), m: real.getMonth(), d: real.getDate() },
        fuera: dia.d < 1 || dia.d > days,
        col: i % 7,
      }
    })
  }, [vista])

  const cuenta = useMemo(() => {
    const next = proximos.find((p): p is Extract<Proximo, { tipo: 'fecha' }> => p.tipo === 'fecha')
    if (!next) return null
    const o = next.ocurrencia
    const nombre = o.evento.frase ?? o.evento.title
    const n = dayNumber(o.desde) - dayNumber(hoy)
    if (n <= 0) return { texto: fill(l.enCurso, { evento: nombre }) }
    if (n === 1) return { texto: fill(l.manana, { evento: nombre }) }
    const [antes, despues] = l.faltan.split('{n}')
    return { n, antes, despues: fill(despues, { evento: nombre }) }
  }, [proximos, hoy, l])

  // Usual-month editions not announced yet (e.g. next Jazz Festival).
  const pendientes = useMemo(
    () =>
      vista.y < hoy.y
        ? []
        : events.filter(
            (ev) =>
              ev.mesHabitual === vista.m + 1 &&
              !ocurrencias.some((o) => o.evento.id === ev.id) &&
              dayNumber({ y: vista.y, m: vista.m + 1, d: 0 }) >= dayNumber(hoy),
          ),
    [events, ocurrencias, vista, hoy],
  )

  const enDia = (dia: Dia) =>
    ocurrencias.filter((o) => dayNumber(o.desde) <= dayNumber(dia) && dayNumber(o.hasta) >= dayNumber(dia))

  const fechaCorta = (o: Ocurrencia) =>
    o.desde.d === o.hasta.d && o.desde.m === o.hasta.m ? `${o.desde.d}` : `${o.desde.d}–${o.hasta.d}`

  return (
    <div className="cal">
      <div className="cal__box" ref={calRef}>
        <div className="cal__top">
          <h2 aria-live="polite">
            {l.meses[vista.m]} <small>{vista.y}</small>
          </h2>
          <div className="cal__nav">
            <button type="button" className="cal__hoy" onClick={() => setVista({ y: hoy.y, m: hoy.m })}>
              {l.hoy}
            </button>
            <button type="button" aria-label={l.anterior} onClick={() => mover(-1)}>
              <Flecha dir="izq" plano />
            </button>
            <button type="button" aria-label={l.siguiente} onClick={() => mover(1)}>
              <Flecha plano />
            </button>
          </div>
        </div>

        <div className="cal__grid">
          {l.dias.map((d) => (
            <div key={d} className="cal__dn" aria-hidden="true">
              {d}
            </div>
          ))}
          {celdas.map(({ dia, fuera, col }) => {
            const evs = fuera ? [] : enDia(dia)
            const barras = evs.filter((o) => dayNumber(o.hasta) > dayNumber(o.desde))
            const puntos = evs.filter((o) => dayNumber(o.hasta) === dayNumber(o.desde))
            const tono = barras[0]?.evento.tono ?? puntos[0]?.evento.tono
            const cls = [
              'cal__d',
              fuera && 'is-fuera',
              col >= 5 && 'is-finde',
              tono && `has-${tono}`,
              !fuera && sameDay(dia, hoy) && 'is-hoy',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <div key={`${dia.m}-${dia.d}`} className={cls}>
                <span className="cal__num">{dia.d}</span>
                {evs.length ? (
                  <span className="cal__sr">{evs.map((o) => o.evento.title).join(', ')}</span>
                ) : null}
                {puntos.map((o) => (
                  <span key={o.evento.id} className={`cal__punto cal__punto--${o.evento.tono}`} aria-hidden="true">
                    {o.evento.title}
                  </span>
                ))}
                {barras.map((o) => {
                  const inicio = sameDay(dia, o.desde) || col === 0
                  const fin = sameDay(dia, o.hasta) || col === 6
                  return (
                    <span
                      key={o.evento.id}
                      className={`cal__barra cal__barra--${o.evento.tono}${inicio ? ' is-inicio' : ''}${fin ? ' is-fin' : ''}`}
                      aria-hidden="true"
                    >
                      {inicio ? o.evento.title : ''}
                    </span>
                  )
                })}
              </div>
            )
          })}
        </div>

        {pendientes.map((ev) => (
          <p key={ev.id} className="cal__vacio">
            <i className={`cal__swatch cal__swatch--${ev.tono}`} />
            {ev.title}: {fill(l.porAnunciar, { mes: l.meses[vista.m], anio: vista.y })}
          </p>
        ))}
        {ocurrencias.length === 0 && pendientes.length === 0 ? (
          <p className="cal__vacio">{l.sinEventos}</p>
        ) : null}
        <ul className="cal__leyenda">
          {(['ss', 'jazz', 'otros'] as const).map((t) => (
            <li key={t}>
              <i className={`cal__swatch cal__swatch--${t}`} />
              {l.leyenda[t]}
            </li>
          ))}
        </ul>
      </div>

      <aside className="cal__side" aria-labelledby="cal-proximos">
        <h2 id="cal-proximos">{l.proximos}</h2>
        {cuenta ? (
          <p className="cal__cuenta">
            {'n' in cuenta ? (
              <>
                {cuenta.antes}
                <b>{cuenta.n}</b>
                {cuenta.despues}
              </>
            ) : (
              cuenta.texto
            )}
          </p>
        ) : null}
        <ul className="cal__lista">
          {proximos.map((p) => {
            const ev = p.tipo === 'fecha' ? p.ocurrencia.evento : p.evento
            const y = p.tipo === 'fecha' ? p.ocurrencia.desde.y : p.y
            const m = p.tipo === 'fecha' ? p.ocurrencia.desde.m : p.m
            const detalle =
              p.tipo === 'fecha' ? ev.texto : fill(l.porAnunciar, { mes: l.meses[m], anio: y })
            return (
              <li key={ev.id} className={`cal__item cal__item--${ev.tono}`}>
                <button
                  type="button"
                  className="cal__ir"
                  onClick={() => irA(y, m)}
                  aria-label={`${l.verEnCalendario}: ${ev.title}`}
                >
                  <span className="cal__fecha">
                    <b>{p.tipo === 'fecha' ? fechaCorta(p.ocurrencia) : '—'}</b>
                    {l.mesesCortos[m]}
                  </span>
                </button>
                <div>
                  <strong>{ev.title}</strong>
                  <span>{detalle}</span>
                  <span className="cal__acciones">
                    {ev.to ? (
                      <Link to={ev.to}>
                        {l.verMas} <Flecha />
                      </Link>
                    ) : (
                      <a href={`#fiesta-${ev.fiesta}`}>
                        {l.fiestaVerMas} <Flecha />
                      </a>
                    )}
                    {p.tipo === 'fecha' ? (
                      <a href={icsHref(p.ocurrencia, l.lugar)} download={`${ev.id}-${y}.ics`}>
                        {l.agregar}
                      </a>
                    ) : null}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      </aside>
    </div>
  )
}
