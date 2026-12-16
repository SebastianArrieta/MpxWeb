import DeCerca from '../components/DeCerca'
import Reveal from '../components/Reveal'
import { useApp } from '../context/AppContext'

/* Mompox de cerca (formerly "Qué ver" + "Galería"): what to see, grouped by
   section — churches, monuments, river, crafts and festivals. Place names and
   map links come from places.json. */
export default function QueVer() {
  const { labels } = useApp()
  const l = labels.queVer
  return (
    <div className="page de-cerca">
      <header className="de-cerca__head">
        <h1>{l.title}</h1>
        <p>{l.tagline}</p>
      </header>
      <Reveal>
        <DeCerca secciones={l.secciones} />
      </Reveal>
      <section className="de-cerca__fuentes" aria-labelledby="de-cerca-fuentes">
        <h2 id="de-cerca-fuentes">{l.fuentesTitle}</h2>
        <ul>
          {l.fuentes.map((f) => (
            <li key={f.url}>
              <a href={f.url} target="_blank" rel="noreferrer">
                {f.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
