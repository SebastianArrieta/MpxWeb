import { useApp } from '../context/AppContext'
import Gallery from '../components/Gallery'
import Reveal from '../components/Reveal'

export default function Galeria() {
  const { labels } = useApp()
  const l = labels.galeriaPagina
  return (
    <div className="page de-cerca">
      <header className="de-cerca__head">
        <h1>{l.title}</h1>
        <p>{l.tagline}</p>
      </header>
      <Reveal>
        <Gallery groups={l.grupos} />
      </Reveal>
    </div>
  )
}
