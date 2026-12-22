/**
 * Date logic for the events calendar. Dates are local calendar days
 * (year, month 0-11, day); `dayNumber` turns them into comparable integers.
 */

export type Dia = { y: number; m: number; d: number }

export type EventoCalendario = {
  id: string
  title: string
  /** Name inside a sentence, e.g. "la Semana Santa". Defaults to title. */
  frase?: string
  tono: 'ss' | 'jazz' | 'otros'
  texto: string
  /** Own page. Without it, "Ver más" opens the festival's tile in the mosaic. */
  to?: string
  /** Id of the matching item in labels.eventos.fiestas. */
  fiesta?: string
  /** Days relative to Easter Sunday, e.g. [-10, 0]. Repeats every year. */
  pascua?: number[]
  /** Fixed yearly date "MM-DD", or a range ["MM-DD", "MM-DD"]. */
  anual?: string | string[]
  /** One-off editions: "YYYY-MM-DD" or ["YYYY-MM-DD", "YYYY-MM-DD"]. */
  ediciones?: (string | string[])[]
  /** Usual month (1-12) for editions whose dates are not announced yet. */
  mesHabitual?: number
}

export type Ocurrencia = {
  evento: EventoCalendario
  desde: Dia
  hasta: Dia
}

export const dayNumber = ({ y, m, d }: Dia) => Math.round(Date.UTC(y, m, d) / 86_400_000)

export function today(): Dia {
  const now = new Date()
  return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() }
}

export const shift = (base: Dia, days: number): Dia => {
  const t = new Date(Date.UTC(base.y, base.m, base.d + days))
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() }
}

const parse = (iso: string): Dia => {
  const [y, m, d] = iso.split('-').map(Number)
  return { y, m: m - 1, d }
}

/** Easter Sunday (Gregorian calendar, anonymous algorithm). */
export function easter(y: number): Dia {
  const a = y % 19
  const b = Math.floor(y / 100)
  const c = y % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return { y, m: month - 1, d: day }
}

/** Easter of the coming Holy Week: this year's, or next year's once Easter Monday has passed. */
export function proximaPascua(hoy: Dia): Dia {
  const pascua = easter(hoy.y)
  return dayNumber(hoy) > dayNumber(shift(pascua, 1)) ? easter(hoy.y + 1) : pascua
}

/** "18 al 29 de marzo de 2027" / "March 18 – 29, 2027"; both months when they differ. */
export function rangoFechas(desde: Dia, hasta: Dia, lang: 'es' | 'en'): string {
  const mes = (f: Dia) =>
    new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', { month: 'long', timeZone: 'UTC' }).format(Date.UTC(f.y, f.m, f.d))
  const mismoMes = desde.m === hasta.m
  if (lang === 'en') return `${mes(desde)} ${desde.d} – ${mismoMes ? '' : `${mes(hasta)} `}${hasta.d}, ${hasta.y}`
  return `${desde.d}${mismoMes ? '' : ` de ${mes(desde)}`} al ${hasta.d} de ${mes(hasta)} de ${hasta.y}`
}

/** Every dated occurrence of an event that touches the given year. */
export function occurrencesInYear(ev: EventoCalendario, y: number): Ocurrencia[] {
  const out: Ocurrencia[] = []
  if (ev.pascua) {
    const sunday = easter(y)
    const [from, to = from] = ev.pascua
    out.push({ evento: ev, desde: shift(sunday, from), hasta: shift(sunday, to) })
  }
  if (ev.anual) {
    const [from, to = from] = typeof ev.anual === 'string' ? [ev.anual] : ev.anual
    const day = (md: string) => parse(`${y}-${md}`)
    out.push({ evento: ev, desde: day(from), hasta: day(to) })
  }
  for (const ed of ev.ediciones ?? []) {
    const [a, b = a] = Array.isArray(ed) ? ed : [ed]
    const desde = parse(a)
    const hasta = parse(b)
    if (desde.y === y || hasta.y === y) out.push({ evento: ev, desde, hasta })
  }
  return out
}

/** Occurrences that overlap a month, sorted by start. */
export function occurrencesInMonth(events: EventoCalendario[], y: number, m: number): Ocurrencia[] {
  const first = dayNumber({ y, m, d: 1 })
  const last = dayNumber({ y, m: m + 1, d: 0 })
  return events
    .flatMap((ev) => [...occurrencesInYear(ev, y - 1), ...occurrencesInYear(ev, y), ...occurrencesInYear(ev, y + 1)])
    .filter((o) => dayNumber(o.desde) <= last && dayNumber(o.hasta) >= first)
    .filter((o, i, all) => all.findIndex((x) => x.evento.id === o.evento.id && dayNumber(x.desde) === dayNumber(o.desde)) === i)
    .sort((a, b) => dayNumber(a.desde) - dayNumber(b.desde))
}

export type Proximo =
  | { tipo: 'fecha'; ocurrencia: Ocurrencia; orden: number }
  | { tipo: 'pendiente'; evento: EventoCalendario; y: number; m: number; orden: number }

/**
 * The next occurrence of every event from `hoy` on. Events whose next
 * edition has no announced date are listed by their usual month.
 */
export function upcoming(events: EventoCalendario[], hoy: Dia): Proximo[] {
  const now = dayNumber(hoy)
  const list: Proximo[] = []
  for (const ev of events) {
    const next = [hoy.y, hoy.y + 1]
      .flatMap((y) => occurrencesInYear(ev, y))
      .filter((o) => dayNumber(o.hasta) >= now)
      .sort((a, b) => dayNumber(a.desde) - dayNumber(b.desde))[0]
    if (next) {
      list.push({ tipo: 'fecha', ocurrencia: next, orden: dayNumber(next.desde) })
      continue
    }
    if (ev.mesHabitual) {
      const m = ev.mesHabitual - 1
      const y = dayNumber({ y: hoy.y, m: m + 1, d: 0 }) >= now ? hoy.y : hoy.y + 1
      list.push({ tipo: 'pendiente', evento: ev, y, m, orden: dayNumber({ y, m, d: 15 }) })
    }
  }
  return list.sort((a, b) => a.orden - b.orden)
}

const ics = (d: Dia) => `${d.y}${String(d.m + 1).padStart(2, '0')}${String(d.d).padStart(2, '0')}`

/** An all-day .ics event as a data URL, for "add to my calendar". */
export function icsHref(o: Ocurrencia, place: string): string {
  const end = shift(o.hasta, 1)
  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mompox//Eventos//ES',
    'BEGIN:VEVENT',
    `UID:${o.evento.id}-${o.desde.y}@mompox`,
    `DTSTAMP:${ics(today())}T000000Z`,
    `DTSTART;VALUE=DATE:${ics(o.desde)}`,
    `DTEND;VALUE=DATE:${ics(end)}`,
    `SUMMARY:${o.evento.title}`,
    `DESCRIPTION:${o.evento.texto}`,
    `LOCATION:${place}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`
}
