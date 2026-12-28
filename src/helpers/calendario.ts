/**
 * Date logic for the events calendar. Dates are local calendar days
 * (year, month 0-11, day); `dayNumber` turns them into comparable integers.
 */

export type Dia = { y: number; m: number; d: number }

export type EventoCalendario = {
  id: string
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

export type Proximo =
  | { tipo: 'fecha'; ocurrencia: Ocurrencia; orden: number }
  | { tipo: 'pendiente'; evento: EventoCalendario; y: number; m: number; orden: number }
  | { tipo: 'sinFecha'; evento: EventoCalendario; orden: number }

/**
 * Every event once, in the order it comes from `hoy` on. Events whose next
 * edition has no announced date go by their usual month; those without a
 * usual month close the list.
 */
export function upcoming(events: EventoCalendario[], hoy: Dia): Proximo[] {
  const now = dayNumber(hoy)
  const list = events.map((ev): Proximo => {
    const next = [hoy.y, hoy.y + 1]
      .flatMap((y) => occurrencesInYear(ev, y))
      .filter((o) => dayNumber(o.hasta) >= now)
      .sort((a, b) => dayNumber(a.desde) - dayNumber(b.desde))[0]
    if (next) return { tipo: 'fecha', ocurrencia: next, orden: dayNumber(next.desde) }
    if (ev.mesHabitual) {
      const m = ev.mesHabitual - 1
      // This year's edition may already be over although its month is not.
      const pasada = dayNumber({ y: hoy.y, m: m + 1, d: 0 }) < now || occurrencesInYear(ev, hoy.y).length > 0
      const y = pasada ? hoy.y + 1 : hoy.y
      // Within the month, keep the place of the latest edition.
      const ultima = ev.ediciones?.flat().pop()
      const d = ultima ? parse(ultima).d : 1
      return { tipo: 'pendiente', evento: ev, y, m, orden: dayNumber({ y, m, d }) }
    }
    return { tipo: 'sinFecha', evento: ev, orden: Number.MAX_SAFE_INTEGER }
  })
  return list.sort((a, b) => a.orden - b.orden)
}

type Lang = 'es' | 'en'

const formato = (lang: Lang, opts: Intl.DateTimeFormatOptions) => (f: Dia) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'es-CO', { ...opts, timeZone: 'UTC' }).format(Date.UTC(f.y, f.m, f.d))

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const nombreMes = (m: number, lang: Lang) => formato(lang, { month: 'long' })({ y: 2024, m, d: 1 })

/** "24 de marzo" / "24 March". */
export const diaMes = (f: Dia, lang: Lang) => `${f.d}${lang === 'en' ? ' ' : ' de '}${nombreMes(f.m, lang)}`

/** Compact date for lists: "18–29 marzo", "30 mayo", "22 mar – 2 abr". */
export function fechaBreve({ desde, hasta }: Ocurrencia, lang: Lang): string {
  if (dayNumber(desde) === dayNumber(hasta)) return `${desde.d} ${nombreMes(desde.m, lang)}`
  if (desde.m === hasta.m) return `${desde.d}–${hasta.d} ${nombreMes(desde.m, lang)}`
  const corto = (f: Dia) => `${f.d} ${nombreMes(f.m, lang).slice(0, 3)}`
  return `${corto(desde)} – ${corto(hasta)}`
}

/** Full date for headings: "Del 18 al 29 de marzo", "1 y 2 de noviembre", "Domingo 30 de mayo". */
export function fechaCompleta({ desde, hasta }: Ocurrencia, lang: Lang): string {
  const dias = dayNumber(hasta) - dayNumber(desde)
  const inicio = desde.m === hasta.m ? `${desde.d}` : diaMes(desde, lang)
  if (dias === 0) return `${mayuscula(formato(lang, { weekday: 'long' })(desde))} ${diaMes(desde, lang)}`
  if (dias === 1) return `${inicio} ${lang === 'en' ? 'and' : 'y'} ${diaMes(hasta, lang)}`
  return lang === 'en' ? `${inicio} to ${diaMes(hasta, lang)}` : `Del ${inicio} al ${diaMes(hasta, lang)}`
}

const ics = (d: Dia) => `${d.y}${String(d.m + 1).padStart(2, '0')}${String(d.d).padStart(2, '0')}`

/** Commas, semicolons, backslashes and line breaks are special in .ics text. */
const icsText = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n')

/** An all-day .ics event as a data URL, for "add to my calendar". */
export function icsHref(o: Ocurrencia, { title, texto, lugar }: { title: string; texto: string; lugar: string }): string {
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
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${icsText(texto)}`,
    `LOCATION:${icsText(lugar)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`
}
