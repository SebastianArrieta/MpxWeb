import { useEffect, useMemo, useState } from 'react'
import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import SelloViaje from '../components/SelloViaje'
import { mediaUrl } from '../helpers/mediaUrl'
import Flecha from '../components/Flecha'
import '../styles/guia.css'

/* Guía práctica — "Libreta de viaje"
   Ambientada en la preparación del viaje: la cabecera es una postal con
   sello y matasellos, lo esencial es un pasaje a Mompox, el mes se elige en
   un almanaque, cada tema lleva su sello de pasaporte y la lista de cosas
   para llevar es una maleta con su etiqueta. */

const ilus = (file: string) => mediaUrl(`media/illustrations/${file}`)

const TONOS = ['teja', 'rio', 'ocre'] as const
const GIROS = [-9, 6, -4, 8, -6, 4, -7]

const MALETA_KEY = 'mpx-guia-maleta'

function Nivel({ valor }: { valor: 'baja' | 'media' | 'alta' }) {
  const n = valor === 'baja' ? 1 : valor === 'media' ? 2 : 3
  return (
    <span className="guia-nivel" aria-hidden="true">
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= n ? 'is-on' : ''} />
      ))}
    </span>
  )
}

function Maleta() {
  const { labels } = useApp()
  const m = labels.guiaPractica.maleta
  const [hechos, setHechos] = useState<number[]>([])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(MALETA_KEY)
      if (raw) setHechos(JSON.parse(raw))
    } catch {
      /* sin almacenamiento: la lista funciona igual, solo no se recuerda */
    }
  }, [])

  const guardar = (next: number[]) => {
    setHechos(next)
    try {
      localStorage.setItem(MALETA_KEY, JSON.stringify(next))
    } catch {
      /* ignorar */
    }
  }

  const toggle = (i: number) => guardar(hechos.includes(i) ? hechos.filter((x) => x !== i) : [...hechos, i])
  const total = m.items.length
  const n = hechos.filter((i) => i < total).length
  const completo = n === total

  return (
    <section className="guia-maleta" aria-labelledby="guia-maleta-title">
      <span className="guia-maleta__asa" aria-hidden="true" />
      <div className="guia-etiqueta" aria-hidden="true">
        <span className="guia-etiqueta__ojal" />
        <span className="guia-etiqueta__titulo">{labels.guiaPractica.etiqueta.titulo}</span>
        <span className="guia-etiqueta__destino">{labels.guiaPractica.etiqueta.destino}</span>
        <span className="guia-etiqueta__cuenta">
          {n}/{total}
        </span>
      </div>
      <div className="guia-maleta__head">
        <p className="guia-eyebrow">{m.eyebrow}</p>
        <h2 id="guia-maleta-title" className="guia-h2">{m.title}</h2>
        <p className="guia-maleta__lead">{m.lead}</p>
        <div className="guia-maleta__progreso" aria-live="polite">
          <span className="guia-maleta__barra" aria-hidden="true">
            <span style={{ width: `${(n / total) * 100}%` }} />
          </span>
          <span>{completo ? m.listo : m.progreso.replace('{n}', String(n)).replace('{total}', String(total))}</span>
        </div>
        {n > 0 && (
          <button type="button" className="guia-maleta__reset" onClick={() => guardar([])}>
            {m.reiniciar}
          </button>
        )}
      </div>
      <ul className="guia-maleta__lista">
        {m.items.map((item, i) => (
          <li key={item}>
            <label className={hechos.includes(i) ? 'is-done' : ''}>
              <input type="checkbox" checked={hechos.includes(i)} onChange={() => toggle(i)} />
              <span className="guia-maleta__check" aria-hidden="true" />
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function GuiaPractica() {
  const { labels } = useApp()
  const l = labels.guiaPractica
  const [mes, setMes] = useState(() => new Date().getMonth())
  const m = l.meses[mes]
  const evento = useMemo(() => ('evento' in m ? (m as { evento?: string; to?: string }) : null), [m])

  const { naturaleza, resto } = useMemo(
    () => ({
      naturaleza: l.secciones.find((s) => s.id === 'naturaleza'),
      resto: l.secciones.filter((s) => s.id !== 'naturaleza'),
    }),
    [l.secciones],
  )

  return (
    <div className="page page--guia guia-page">
      {/* Cabecera: postal de la Albarrada */}
      <header className="guia-postal">
        <div className="guia-postal__texto">
          <p className="guia-eyebrow">{l.eyebrow}</p>
          <h1 className="guia-postal__title">{l.title}</h1>
          <p className="guia-postal__tagline">{l.tagline}</p>
          <p className="guia-actualizado">{l.actualizado}</p>
        </div>
        <figure className="guia-postal__carta">
          <div className="guia-postal__foto">
            <img src={mediaUrl(l.heroImage)} alt="" loading="eager" decoding="async" />
          </div>
          <figcaption className="guia-postal__pie">{l.postal.pie}</figcaption>
          <span className="guia-postal__estampilla" aria-hidden="true">
            <span className="guia-postal__estampilla-img">
              <img src={mediaUrl('media/images/que-ver/santa-barbara-atardecer.webp')} alt="" loading="eager" />
            </span>
            <span className="guia-postal__estampilla-txt">{l.postal.sello}</span>
          </span>
          <svg className="guia-postal__matasellos" viewBox="0 0 200 90" aria-hidden="true" focusable="false">
            <circle cx="45" cy="45" r="38" fill="none" strokeWidth="2" />
            <circle cx="45" cy="45" r="30" fill="none" strokeWidth="1" />
            <text x="45" y="42" textAnchor="middle" className="guia-postal__matasellos-txt">MOMPOX</text>
            <text x="45" y="56" textAnchor="middle" className="guia-postal__matasellos-txt guia-postal__matasellos-txt--sm">BOLÍVAR</text>
            {[22, 34, 46, 58, 70].map((y) => (
              <path key={y} d={`M90 ${y} q14 -7 28 0 t28 0 t28 0 t26 0`} fill="none" strokeWidth="2" />
            ))}
          </svg>
        </figure>
      </header>

      {/* Lo esencial: pasaje a Mompox */}
      <Reveal>
        <section className="guia-pasaje" aria-labelledby="guia-esencial-title">
          <div className="guia-pasaje__cuerpo">
            <div className="guia-pasaje__cabeza">
              <h2 id="guia-esencial-title" className="guia-pasaje__titulo">{l.pasaje.titulo}</h2>
              <span className="guia-pasaje__clase">{l.pasaje.clase}</span>
            </div>
            <div className="guia-pasaje__ruta">
              <div>
                <span className="guia-pasaje__k">{l.pasaje.desde}</span>
                <strong>{l.pasaje.desdeValor}</strong>
              </div>
              <span className="guia-pasaje__trayecto" aria-hidden="true" />
              <div>
                <span className="guia-pasaje__k">{l.pasaje.hacia}</span>
                <strong>{l.pasaje.haciaValor}</strong>
              </div>
            </div>
            <dl className="guia-pasaje__campos">
              {l.esencial.map((x) => (
                <div key={x.label}>
                  <dt>{x.label}</dt>
                  <dd>{x.valor}</dd>
                  <dd className="guia-pasaje__nota">{x.nota}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="guia-pasaje__talon" aria-hidden="true">
            <span className="guia-pasaje__talon-txt">{l.pasaje.talon}</span>
            <svg className="guia-pasaje__barras" viewBox="0 0 40 120" preserveAspectRatio="none">
              {[2, 5, 7, 11, 13, 14, 18, 21, 23, 26, 29, 30, 33, 36, 38].map((x, i) => (
                <rect key={x} x="0" y={x * 3} width="40" height={i % 3 === 0 ? 2.4 : 1.2} />
              ))}
            </svg>
            <span className="guia-pasaje__talon-mpx">MPX</span>
          </div>
        </section>
      </Reveal>

      {/* ¿Cuándo vas? */}
      <section className="guia-cuando" aria-labelledby="guia-cuando-title">
        <Reveal className="guia-cuando__head">
          <p className="guia-eyebrow">{l.cuandoEyebrow}</p>
          <h2 id="guia-cuando-title" className="guia-h2">{l.cuandoTitle}</h2>
          <p className="guia-cuando__lead">{l.cuandoLead}</p>
        </Reveal>
        <div className="guia-meses" role="group" aria-label={l.cuandoTitle}>
          {l.meses.map((x, i) => (
            <button
              key={x.corto}
              type="button"
              className={`guia-mes guia-mes--${x.lluvia}${i === mes ? ' is-active' : ''}${'evento' in x ? ' has-evento' : ''}`}
              aria-pressed={i === mes}
              aria-label={x.nombre}
              onClick={() => setMes(i)}
            >
              {x.corto}
            </button>
          ))}
        </div>
        <div className="guia-mes-panel" aria-live="polite">
          <div className="guia-mes-panel__nombre">{m.nombre}</div>
          <dl className="guia-mes-panel__datos">
            <div>
              <dt>{l.lluviaLabel}</dt>
              <dd>
                <Nivel valor={m.lluvia as 'baja' | 'media' | 'alta'} />
                {l.niveles[m.lluvia as 'baja' | 'media' | 'alta']}
              </dd>
            </div>
            <div>
              <dt>{l.genteLabel}</dt>
              <dd>
                <Nivel valor={m.gente as 'baja' | 'media' | 'alta'} />
                {l.niveles[m.gente as 'baja' | 'media' | 'alta']}
              </dd>
            </div>
          </dl>
          <p className="guia-mes-panel__nota">{m.nota}</p>
          {evento?.to && (
            <Link to={evento.to} className="guia-mes-panel__evento">
              {l.eventoLabel} {evento.evento} <Flecha />
            </Link>
          )}
        </div>
      </section>

      {/* Temas */}
      <section className="guia-temas" aria-labelledby="guia-temas-title">
        <Reveal className="guia-temas__head">
          <p className="guia-eyebrow">{l.seccionesEyebrow}</p>
          <h2 id="guia-temas-title" className="guia-h2">{l.seccionesTitle}</h2>
        </Reveal>
        <div className="guia-temas__grid">
          {resto.map((s, i) => (
            <Reveal key={s.id} delay={(i % 2) * 0.08} className="guia-tema-wrap">
              <article className="guia-tema" id={s.id} aria-labelledby={`${s.id}-title`}>
                <SelloViaje
                  tema={s.id}
                  label={l.sellos[s.id as keyof typeof l.sellos]}
                  tono={TONOS[i % 3]}
                  giro={GIROS[i % GIROS.length]}
                />
                <p className="guia-tema__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="guia-tema__title" id={`${s.id}-title`}>{s.title}</h3>
                <p className="guia-tema__clave">{l.claves[s.id as keyof typeof l.claves]}</p>
                <details className="guia-tema__detalles">
                  <summary>{l.verDetalles}</summary>
                  <ul>
                    {s.items.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </details>
              </article>
            </Reveal>
          ))}
        </div>

        {naturaleza && (
          <Reveal>
            <article className="guia-rio" id={naturaleza.id} aria-labelledby={`${naturaleza.id}-title`}>
              <div className="guia-rio__copy">
                <p className="guia-tema__num" aria-hidden="true">{String(resto.length + 1).padStart(2, '0')}</p>
                <h3 className="guia-tema__title" id={`${naturaleza.id}-title`}>{naturaleza.title}</h3>
                <p className="guia-tema__clave">{l.claves.naturaleza}</p>
                <ul>
                  {naturaleza.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <img className="guia-rio__canoa" src={ilus('canoa.webp')} alt="" loading="lazy" />
              <SelloViaje tema="naturaleza" label={l.sellos.naturaleza} tono="ocre" giro={10} />
            </article>
          </Reveal>
        )}
      </section>

      <Maleta />

      {/* Preguntas frecuentes sobre franja de río */}
      <section className="guia-faq" id="faq" aria-labelledby="faq-title">
        <div className="guia-faq__inner">
          <p className="guia-eyebrow guia-eyebrow--claro">{labels.site.fullName}</p>
          <h2 className="guia-h2 guia-h2--claro" id="faq-title">{l.faqTitle}</h2>
          <div className="guia-faq__lista">
            {l.faq.map((item) => (
              <details key={item.q} className="guia-faq__item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
          <Link to="/mapa" className="btn btn--primary guia-faq__cta">
            {l.cta} <Flecha />
          </Link>
        </div>
      </section>

      <section className="guia-fuentes" aria-labelledby="fuentes-title">
        <h2 id="fuentes-title">{l.fuentesTitle}</h2>
        <p>{l.fuentesNota}</p>
        <ul>
          {l.fuentes.map((f) => (
            <li key={f.url}>
              <a href={f.url} target="_blank" rel="noreferrer">{f.label}</a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
