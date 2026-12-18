import { Link } from '../components/LocaleLink'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import Flecha from '../components/Flecha'
import '../styles/carreras.css'
import '../styles/midnight.css'

/* Mompox Midnight — "Verbena de medianoche".
   Feria nocturna en la Calle del Medio (Corporación Todos por Mompox, 2025) y
   su recorrido por Bolívar con la Gobernación (Turbaco, Calamar, Magangué).
   Guirnalda de bombillos, reloj con la ventana 5:00 p.m. → 12:00, toldos de
   feria y una ruta de farolitos. Todo dato sale de las fuentes enlazadas en
   labels.midnight.fuentes. */

type Source = { id: string; label: string; url: string }

// Reloj: 12 en la cima; las 5 quedan a 150°. La ventana del evento va de 5 a 12.
const R = 92
const C = 110
const punto = (h: number, r = R) => {
  const a = ((h % 12) / 12) * Math.PI * 2 - Math.PI / 2
  return [C + r * Math.cos(a), C + r * Math.sin(a)] as const
}
const [x5, y5] = punto(5)
const [x12, y12] = punto(12)
const ARCO = `M${x5.toFixed(1)} ${y5.toFixed(1)} A${R} ${R} 0 1 1 ${x12.toFixed(1)} ${y12.toFixed(1)}`

// Iconos de línea para los toldos (cuadro 40 × 40)
const ICONOS: Record<string, string> = {
  musica: 'M15 28a4 4 0 1 1-4-4 4 4 0 0 1 4 4zm0 0V10l16-4v18 M31 24a4 4 0 1 1-4-4 4 4 0 0 1 4 4z M15 15l16-4',
  cine: 'M6 12h28v18H6z M6 12l4-6h6l-4 6 M16 12l4-6h6l-4 6 M26 12l4-6h4 M17 17l8 4-8 4z',
  danza: 'M20 8a3 3 0 1 1 0 .1 M20 12v10l-6 10 M20 22l6 10 M12 16l8-2 8 4',
  rifas: 'M6 14h28v6a3 3 0 0 0 0 6v6H6v-6a3 3 0 0 0 0-6z M22 14v18 M12 20h4 M12 26h4',
}

export default function Midnight() {
  const { labels } = useApp()
  const l = labels.midnight
  const fuentes: Source[] = l.fuentes

  return (
    <div className="page mn-page">
      {/* 1 · Cabecera: guirnalda + reloj */}
      <header className="mn-hero">
        <svg className="mn-guirnalda" viewBox="0 0 1000 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M0 12 Q250 70 500 26 Q750 70 1000 12" className="mn-guirnalda__cable" />
        </svg>
        <div className="mn-bombillos" aria-hidden="true">
          {Array.from({ length: 13 }, (_, i) => (
            <span key={i} className="mn-bombillo" style={{ left: `${4 + i * 7.6}%`, ['--d' as string]: `${(i % 4) * -0.7}s`, ['--y' as string]: `${[1.45, 2.23, 2.73, 2.93, 2.85, 2.48, 1.82, 2.43, 2.82, 2.93, 2.76, 2.29, 1.54][i]}rem` }} />
          ))}
        </div>

        <div className="mn-hero__copy">
          <p className="mn-eyebrow">{l.eyebrow}</p>
          <h1 className="mn-hero__title">
            Mompox <span>Midnight</span>
          </h1>
          <p className="mn-hero__tagline">{l.tagline}</p>
          <p className="mn-hero__fecha">
            <span className="mn-hero__edicion">{l.edicionLabel}</span>
            {l.fecha} · {l.lugar}
          </p>
        </div>

        <figure className="mn-reloj" aria-label={`${l.relojLabel}: ${l.relojDesde} – ${l.relojHasta}`}>
          <svg viewBox="0 0 220 220" aria-hidden="true" focusable="false">
            <circle cx={C} cy={C} r={104} className="mn-reloj__cara" />
            {Array.from({ length: 12 }, (_, i) => {
              const [a, b] = punto(i, 84)
              const [c, d] = punto(i, i % 3 === 0 ? 74 : 79)
              return <line key={i} x1={a} y1={b} x2={c} y2={d} className="mn-reloj__marca" />
            })}
            <path d={ARCO} className="mn-reloj__brillo" />
            <path d={ARCO} className="mn-reloj__arco" />
            <circle cx={x5} cy={y5} r={6} className="mn-reloj__punto" />
            <circle cx={x12} cy={y12} r={8} className="mn-reloj__punto is-fin" />
            <line x1={C} y1={C} x2={C} y2={C - 58} className="mn-reloj__aguja" />
            <line x1={C} y1={C} x2={C} y2={C - 40} className="mn-reloj__aguja is-corta" />
            <circle cx={C} cy={C} r={5} className="mn-reloj__eje" />
          </svg>
          <figcaption>
            <span className="mn-reloj__hora">{l.relojDesde}</span>
            <span className="mn-reloj__flecha" aria-hidden="true"><Flecha plano /></span>
            <span className="mn-reloj__hora is-fin">{l.relojHasta}</span>
          </figcaption>
        </figure>
      </header>

      {/* 2 · Qué hubo en la noche: toldos */}
      <section className="mn-section" aria-labelledby="mn-noche-title">
        <Reveal className="mn-section__head">
          <h2 id="mn-noche-title" className="mn-titulo">{l.nocheTitle}</h2>
          <p className="mn-lead">{l.nocheLead}</p>
        </Reveal>
        <div className="mn-toldos">
          {l.toldos.map((t, i) => (
            <Reveal key={t.id} delay={i * 0.06}>
              <article className={`mn-toldo mn-toldo--${i % 4}`}>
                <span className="mn-toldo__lona" aria-hidden="true" />
                <svg className="mn-toldo__icono" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
                  <path d={ICONOS[t.id] ?? ''} />
                </svg>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3 · Quién la hace */}
      <section className="mn-section mn-quien" aria-labelledby="mn-quien-title">
        <Reveal className="mn-quien__datos">
          <h2 id="mn-quien-title" className="mn-titulo">{l.quienTitle}</h2>
          <dl>
            {l.quien.map((q) => (
              <div key={q.k}>
                <dt>{q.k}</dt>
                <dd>{q.v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <Reveal delay={0.08}>
          <blockquote className="mn-frase">
            <p>«{l.frase}»</p>
            <footer>{l.fraseFuente}</footer>
          </blockquote>
        </Reveal>
      </section>

      {/* 4 · De Mompox para Bolívar: ruta de farolitos */}
      <section className="mn-section mn-ruta" aria-labelledby="mn-ruta-title">
        <Reveal className="mn-section__head">
          <h2 id="mn-ruta-title" className="mn-titulo mn-titulo--claro">{l.rutaTitle}</h2>
          <p className="mn-lead mn-lead--claro">{l.rutaLead}</p>
        </Reveal>
        <ol className="mn-farolitos">
          {l.ruta.map((r, i) => (
            <li key={r.lugar} className={`mn-farolito is-${r.estado}`}>
              <Reveal delay={i * 0.07}>
                <span className="mn-farolito__luz" aria-hidden="true" />
                <p className="mn-farolito__fecha">{r.fecha}</p>
                <h3>{r.lugar}</h3>
                <p className="mn-farolito__texto">{r.texto}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      {/* Aviso y fuentes */}
      <section className="mn-section mn-cierre" aria-labelledby="mn-fuentes-title">
        <aside className="mn-aviso">
          <h2 className="mn-aviso__title">{l.avisoTitle}</h2>
          <p>{l.aviso}</p>
        </aside>
        <div>
          <h2 id="mn-fuentes-title" className="mn-titulo mn-titulo--sm">{l.fuentesTitle}</h2>
          <details className="rc-sources__details">
            <summary className="btn btn--ghost rc-sources__toggle">{l.fuentesBoton}</summary>
            <div className="rc-sources__panel">
              <ul className="rc-sources__list">
                {fuentes.map((s) => (
                  <li key={s.id}>
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.label} <Flecha dir="ext" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        </div>
      </section>

      <nav className="rc-cta" aria-label={labels.eventos.title}>
        <Link to="/eventos" className="btn btn--primary">{l.cta.eventos}</Link>
        <Link to="/mapa" className="btn btn--ghost">{l.cta.mapa}</Link>
      </nav>
    </div>
  )
}
