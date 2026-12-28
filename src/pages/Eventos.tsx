import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { Link } from '../components/LocaleLink'
import Flecha from '../components/Flecha'
import datos from '../../content/eventos.json'
import { mediaUrl } from '../helpers/mediaUrl'
import {
  dayNumber,
  diaMes,
  easter,
  fechaBreve,
  fechaCompleta,
  icsHref,
  nombreMes,
  shift,
  today,
  upcoming,
  type EventoCalendario,
  type Proximo,
} from '../helpers/calendario'
import '../styles/eventos.css'

type Foto = { src: string; w: number; h: number; credito?: string }

/** Dates, links and photos shared by both languages (content/eventos.json). */
type Datos = EventoCalendario & { enlace?: string; portada: { src: string }; fotos?: Foto[] }

type Lang = 'es' | 'en'

const DATOS = datos as Datos[]

const fill = (tpl: string, vars: Record<string, string | number>) =>
  Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), tpl)

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "a, b y c" / "a, b and c". */
const enumerar = (xs: string[], lang: Lang) =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${lang === 'en' ? 'and' : 'y'} ${xs[xs.length - 1]}`

const eventoDe = (p: Proximo) => (p.tipo === 'fecha' ? p.ocurrencia.evento : p.evento) as Datos

const anioDe = (p: Proximo) =>
  p.tipo === 'fecha' ? p.ocurrencia.desde.y : p.tipo === 'pendiente' ? p.y : null

/** Replaces "{pascua-4}" with that day of the event's own year: "24 de marzo". */
const conFechas = (texto: string, anio: number, lang: Lang) =>
  texto.replace(/\{pascua([+-]\d+)\}/g, (_, n) => diaMes(shift(easter(anio), Number(n)), lang))

/**
 * Eventos: the year as a programme. A list with every festival in the order
 * it comes, next to a photo that follows the pointer; below, each festival is
 * told once. Dates come from content/eventos.json, so the order, the next
 * festival and the years keep themselves up to date.
 */
export default function Eventos() {
  const { labels, lang } = useApp()
  const l = labels.eventos
  const hoy = useMemo(today, [])
  const proximos = useMemo(() => upcoming(DATOS, hoy), [hoy])

  const fiestas = proximos.map((p) => {
    const evento = eventoDe(p)
    const anio = anioDe(p)
    const t = l.fiestas.find((f) => f.id === evento.id)!
    return { p, evento, anio, t, texto: t.texto.map((x) => conFechas(x, anio ?? hoy.y, lang)) }
  })
  type Fiesta = (typeof fiestas)[number]

  const anios = [...new Set(fiestas.flatMap((f) => (f.anio === null ? [] : [f.anio])))]
  const variosAnios = anios.length > 1
  const titulo = variosAnios
    ? fill(l.tituloAnios, { desde: anios[0], hasta: anios[anios.length - 1] })
    : fill(l.tituloAnio, { anio: anios[0] })
  // Only dates of the following year need to say which year they belong to.
  const conAnio = (fecha: string, anio: number, union: string) =>
    anio === anios[0] ? fecha : `${fecha}${union}${anio}`

  const breve = ({ p }: Fiesta) => {
    if (p.tipo === 'sinFecha') return l.sinFecha
    if (p.tipo === 'pendiente') return conAnio(capital(nombreMes(p.m, lang)), p.y, ' ')
    return conAnio(fechaBreve(p.ocurrencia, lang), p.ocurrencia.desde.y, ' ')
  }

  const cuando = ({ p, t }: Fiesta) => {
    const de = lang === 'en' ? ' ' : ' de '
    if (p.tipo === 'sinFecha') return `${l.sinFecha}, ${t.donde}`
    if (p.tipo === 'pendiente') {
      return fill(l.diaPorAnunciar, { mes: conAnio(capital(nombreMes(p.m, lang)), p.y, de) })
    }
    return `${conAnio(fechaCompleta(p.ocurrencia, lang), p.ocurrencia.desde.y, de)}, ${t.donde}`
  }

  const siguiente = fiestas.find((f) => f.p.tipo === 'fecha') ?? fiestas[0]
  const cuenta = () => {
    if (siguiente.p.tipo !== 'fecha') return siguiente.t.title
    const n = dayNumber(siguiente.p.ocurrencia.desde) - dayNumber(hoy)
    const evento = siguiente.t.frase
    return fill(n <= 0 ? l.enCurso : n === 1 ? l.manana : l.faltan, { n, evento })
  }

  const pendientes = fiestas.filter((f) => f.p.tipo === 'pendiente').map((f) => f.t.frase)
  const nota = pendientes.length
    ? capital(
        fill(pendientes.length > 1 ? l.notaPendientes : l.notaPendiente, {
          eventos: enumerar(pendientes, lang),
        }),
      )
    : null

  const [senalada, setSenalada] = useState<string | null>(null)
  const activa = fiestas.find((f) => f.evento.id === senalada) ?? siguiente
  const otra = activa !== siguiente

  const conFoto = fiestas.filter((f) => f.evento.fotos?.length === 1)

  return (
    <div className="page eventos">
      <h1>{titulo}</h1>

      <section className="eventos__programa" aria-label={l.programa}>
        <figure>
          <div className="eventos__foto">
            <img src={mediaUrl(siguiente.evento.portada.src)} alt={otra ? '' : siguiente.t.portada} />
            {otra ? (
              <img key={activa.evento.id} src={mediaUrl(activa.evento.portada.src)} alt={activa.t.portada} />
            ) : null}
          </div>
          <figcaption>{otra ? activa.t.pie || `${activa.t.title}.` : cuenta()}</figcaption>
        </figure>
        <div>
          <ol className="eventos__lista">
            {fiestas.map((f) => (
              <li key={f.evento.id}>
                <a
                  href={`#fiesta-${f.evento.id}`}
                  className={f === activa ? 'is-activa' : undefined}
                  onMouseEnter={() => setSenalada(f.evento.id)}
                  onFocus={() => setSenalada(f.evento.id)}
                >
                  <span>{breve(f)}</span>
                  <b>{f.t.title}</b>
                </a>
              </li>
            ))}
          </ol>
          {nota ? <p className="eventos__nota">{nota}</p> : null}
        </div>
      </section>

      {fiestas.map((f) => {
        const { p, evento, t, texto } = f
        const fotos = evento.fotos ?? []
        const una = fotos.length === 1 ? fotos[0] : null
        const cls = [
          'fiesta',
          fotos.length === 3 && 'fiesta--ancha',
          (fotos.length === 1 || fotos.length === 2) && 'fiesta--foto',
          // Single photos alternate sides, whatever order the year brings.
          una && conFoto.indexOf(f) % 2 === 0 && 'fiesta--izquierda',
          una && una.h > una.w && 'fiesta--alta',
        ]
          .filter(Boolean)
          .join(' ')
        const idTitulo = `fiesta-${evento.id}-titulo`
        const pie = una
          ? [t.pie, una.credito && `${l.fotoLabel} ${una.credito}`].filter(Boolean).join(' ')
          : ''
        const cabeza = (
          <div className="fiesta__cabeza">
            <h2 id={idTitulo}>{t.title}</h2>
            <p className="fiesta__cuando">{cuando(f)}</p>
          </div>
        )
        const cuerpo = (
          <div className="fiesta__texto">
            {texto.map((x) => (
              <p key={x}>{x}</p>
            ))}
            {t.horario.length ? (
              <dl className="fiesta__horario">
                {t.horario.map((h) => (
                  <div key={h.hora}>
                    <dt>{h.hora}</dt>
                    <dd>{h.texto}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <p className="fiesta__enlaces">
              {evento.enlace ? <Link to={evento.enlace}>{t.enlace}</Link> : null}
              {p.tipo === 'fecha' ? (
                <a
                  href={icsHref(p.ocurrencia, { title: t.title, texto: texto[0], lugar: l.lugar })}
                  download={`${evento.id}-${p.ocurrencia.desde.y}.ics`}
                  aria-label={`${l.guardar}: ${t.title}`}
                >
                  {l.guardar}
                </a>
              ) : null}
            </p>
          </div>
        )
        return (
          <section key={evento.id} id={`fiesta-${evento.id}`} className={cls} aria-labelledby={idTitulo}>
            {fotos.length ? (
              <figure>
                <div className={`fiesta__fotos--${fotos.length}`}>
                  {fotos.map((foto, i) => (
                    <img
                      key={foto.src}
                      src={mediaUrl(foto.src)}
                      width={foto.w}
                      height={foto.h}
                      alt={t.fotos[i]}
                      loading="lazy"
                      decoding="async"
                    />
                  ))}
                </div>
                {pie ? <figcaption>{pie}</figcaption> : null}
              </figure>
            ) : null}
            {fotos.length === 1 || fotos.length === 2 ? (
              <div>
                {cabeza}
                {cuerpo}
              </div>
            ) : (
              <>
                {cabeza}
                {cuerpo}
              </>
            )}
          </section>
        )
      })}

      <p className="eventos__fuente">
        {l.fuente}{' '}
        <a href={l.fuenteLink} target="_blank" rel="noreferrer">
          {l.fuenteLinkLabel} <Flecha dir="ext" />
        </a>
      </p>
    </div>
  )
}
