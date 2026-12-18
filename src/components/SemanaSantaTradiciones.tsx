import { useApp } from '../context/AppContext'
import Reveal from './Reveal'
import Flecha from './Flecha'
import '../styles/carreras.css'
import '../styles/semana-santa-tradiciones.css'

/* Semana Santa — tradiciones (contenido ampliado).
   Secciones editoriales en el mismo lenguaje del "programa impreso" (.ss-*):
   la leyenda de los tres Cristos, la vestimenta del nazareno, los que anuncian
   el paso (trompetero, campanero, matraquero, carguero), la Semana Santica y
   las fuentes. Los textos viven en labels.semanaSanta.tradiciones; buena parte
   proviene del blog Mompox Colombia (Luis Alfredo Domínguez Hazbún), usado con
   su autorización. */

type Parte = 'cristos' | 'procesion' | 'santica' | 'fuentes'

// Iconos de línea (cuadro 48 × 48) para quienes anuncian el paso
const ICONOS: Record<string, string> = {
  trompetero: 'M8 22h10l18-10v24L18 26H8z M12 26l3 12h5l-2-12 M40 18c2 2 2 10 0 12',
  campanero: 'M24 6v4 M14 32c0-12 3-20 10-20s10 8 10 20z M10 32h28 M21 36a3 3 0 0 0 6 0',
  matraquero: 'M10 14h20v20H10z M30 20h8v8h-8 M14 18v12 M18 18v12 M22 18v12 M26 18v12 M38 24h4',
  carguero: 'M6 14h36 M10 14v-4h28v4 M14 14l-2 26 M34 14l2 26 M24 14v26 M18 40h12',
}

export default function SemanaSantaTradiciones({ parte }: { parte: Parte }) {
  const { labels } = useApp()
  const t = labels.semanaSanta.tradiciones

  if (parte === 'cristos') {
    const c = t.cristos
    return (
      <section className="ss-tr ss-tr-cristos" aria-labelledby="ss-tr-cristos-title">
        <Reveal className="ss-tr-cristos__grid">
          <div className="ss-tr-cristos__texto">
            <p className="ss-intro__eyebrow">{c.eyebrow}</p>
            <h2 id="ss-tr-cristos-title" className="ss-tr__title">{c.title}</h2>
            {c.parrafos.map((p) => (
              <p key={p} className="ss-tr__p">{p}</p>
            ))}
          </div>
          <aside className="ss-tr-cristos__cajas" aria-label={c.destinosTitle}>
            <p className="ss-tr__label">{c.destinosTitle}</p>
            <ol className="ss-tr-cajas">
              {c.destinos.map((d, i) => (
                <li key={d.lugar} className={i === 0 ? 'is-mompox' : undefined}>
                  <span className="ss-tr-cajas__cruz" aria-hidden="true">✝</span>
                  <span className="ss-tr-cajas__lugar">{d.lugar}</span>
                  <span className="ss-tr-cajas__region">{d.region}</span>
                  {d.nota && <span className="ss-tr-cajas__nota">{d.nota}</span>}
                </li>
              ))}
            </ol>
            <p className="ss-tr__nota">{c.nota}</p>
          </aside>
        </Reveal>
      </section>
    )
  }

  if (parte === 'procesion') {
    const v = t.vestimenta
    const r = t.roles
    return (
      <section className="ss-tr ss-tr-procesion" aria-labelledby="ss-tr-vestimenta-title">
        <Reveal className="ss-tr-vestimenta">
          <div className="ss-tr-vestimenta__head">
            <p className="ss-intro__eyebrow">{v.eyebrow}</p>
            <h2 id="ss-tr-vestimenta-title" className="ss-tr__title">{v.title}</h2>
            <p className="ss-tr__p">{v.intro}</p>
            <p className="ss-tr-muestra">
              <span className="ss-tr-muestra__color" aria-hidden="true" />
              {v.colorNombre}
            </p>
          </div>
          <ol className="ss-tr-piezas">
            {v.piezas.map((p, i) => (
              <li key={p.nombre}>
                <span className="ss-chapter__num">{String(i + 1).padStart(2, '0')}</span>
                <h3>{p.nombre}</h3>
                <p>{p.texto}</p>
              </li>
            ))}
          </ol>
        </Reveal>

        <div className="ss-tr-roles" aria-labelledby="ss-tr-roles-title">
          <Reveal className="ss-tr-roles__head">
            <p className="ss-intro__eyebrow">{r.eyebrow}</p>
            <h2 id="ss-tr-roles-title" className="ss-tr__title">{r.title}</h2>
            <p className="ss-tr__p">{r.intro}</p>
          </Reveal>
          <div className="ss-tr-roles__grid">
            {r.items.map((item, i) => (
              <Reveal key={item.id} delay={i * 0.05}>
                <article className={`ss-tr-rol ss-tr-rol--${item.id}`}>
                  <svg className="ss-tr-rol__icono" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
                    <path d={ICONOS[item.id] ?? ''} />
                  </svg>
                  <h3>{item.nombre}</h3>
                  <p className="ss-tr-rol__viste">
                    <span>{r.vesteLabel}</span> {item.viste}
                  </p>
                  <p>{item.texto}</p>
                  {item.dato && <p className="ss-tr-rol__dato">{item.dato}</p>}
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (parte === 'santica') {
    const s = t.santica
    return (
      <section className="ss-tr ss-tr-santica" aria-labelledby="ss-tr-santica-title">
        <Reveal className="ss-tr-santica__head">
          <p className="ss-intro__eyebrow">{s.eyebrow}</p>
          <h2 id="ss-tr-santica-title" className="ss-tr__title ss-tr__title--grande">{s.title}</h2>
          <p className="ss-intro__lead ss-tr-santica__lead">{s.lead}</p>
        </Reveal>

        <Reveal className="ss-tr-santica__grid">
          <dl className="ss-tr-datos">
            {s.datos.map((d) => (
              <div key={d.k}>
                <dt>{d.k}</dt>
                <dd>{d.v}</dd>
              </div>
            ))}
          </dl>

          <div className="ss-tr-santica__listas">
            <p className="ss-tr__label">{s.momentosTitle}</p>
            <ol className="ss-tr-momentos">
              {s.momentos.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ol>
            <p className="ss-tr__label">{s.pasosTitle}</p>
            <ul className="ss-tr-pasitos">
              {s.pasos.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        </Reveal>

        <Reveal className="ss-tr-historia">
          <p className="ss-tr__label">{s.historiaTitle}</p>
          <ol className="ss-tr-historia__lista">
            {s.historia.map((h) => (
              <li key={h.year}>
                <span className="ss-tr-historia__year">{h.year}</span>
                <p>{h.texto}</p>
              </li>
            ))}
          </ol>
          <p className="ss-tr-historia__cierre">{s.cierre}</p>
        </Reveal>
      </section>
    )
  }

  const f = t.fuentes
  return (
    <section className="ss-tr ss-tr-fuentes" aria-labelledby="ss-tr-fuentes-title">
      <h2 id="ss-tr-fuentes-title" className="ss-tr__title ss-tr__title--sm">{f.title}</h2>
      <p className="ss-tr__p">{f.credito}</p>
      <details className="rc-sources__details">
        <summary className="btn btn--ghost rc-sources__toggle">{f.boton}</summary>
        <div className="rc-sources__panel">
          <ul className="rc-sources__list">
            {f.items.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label} <Flecha dir="ext" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </section>
  )
}
