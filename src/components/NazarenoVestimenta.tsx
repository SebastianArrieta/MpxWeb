import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useReducedMotion } from 'motion/react'
import { useApp } from '../context/AppContext'
import { mediaUrl } from '../helpers/mediaUrl'
import type { Figura, NazarenoScene, Pieza } from '../three/nazarenoScene'
import Reveal from './Reveal'

type Estado = 'espera' | 'cargando' | 'listo' | 'sin3d'

/* La vestimenta del nazareno, pieza por pieza: un modelo 3D que se gira con el
   dedo y del que se separa la prenda elegida. Hay cuatro figuras: el carguero y
   los tres que anuncian el paso. three.js y el primer modelo se descargan solo
   cuando la sección se acerca a la pantalla, y los demás al elegirlos; sin WebGL
   (o si algo falla) queda la lista de prendas con sus textos. */
export default function NazarenoVestimenta() {
  const { labels } = useApp()
  const v = labels.semanaSanta.tradiciones.vestimenta
  const reduce = useReducedMotion() ?? false
  const [estado, setEstado] = useState<Estado>('espera')
  const [figura, setFigura] = useState<Figura>('carguero')
  const [pieza, setPieza] = useState<Pieza | null>(null)
  const visor = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLDivElement>(null)
  const escena = useRef<NazarenoScene | null>(null)
  const elegida = useRef<Figura>(figura)
  const actual = v.figuras.find((f) => f.id === figura) ?? v.figuras[0]
  // Typed on purpose: a garment without `pieza` must not compile
  const catalogo: { id: string; pieza: string; nombre: string; texto: string }[] = v.piezas
  const piezas = actual.piezas.flatMap((id) => catalogo.filter((p) => p.id === id))

  useEffect(() => {
    const node = visor.current
    const container = lienzo.current
    if (!node || !container) return
    let vivo = true
    const caer = () => {
      escena.current?.dispose()
      escena.current = null
      setEstado('sin3d')
    }

    const cargar = async () => {
      setEstado('cargando')
      try {
        const { createNazareno } = await import('../three/nazarenoScene')
        if (!vivo) return
        const creada = createNazareno({
          container,
          resolve: mediaUrl,
          reducedMotion: reduce,
          onPick: setPieza,
          onLost: caer,
        })
        escena.current = creada
        await creada.show(elegida.current)
        if (vivo && escena.current) setEstado('listo')
      } catch {
        if (vivo) caer()
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        void cargar()
      },
      { rootMargin: '500px 0px' },
    )
    observer.observe(node)
    return () => {
      vivo = false
      observer.disconnect()
      escena.current?.dispose()
      escena.current = null
    }
  }, [reduce])

  useEffect(() => {
    if (estado === 'listo') escena.current?.select(pieza)
  }, [pieza, estado])

  const elegir = async (id: Figura) => {
    if (id === figura) return
    setFigura(id)
    setPieza(null)
    elegida.current = id
    const creada = escena.current
    if (!creada) return
    setEstado('cargando')
    try {
      await creada.show(id)
      if (elegida.current === id && escena.current === creada) setEstado('listo')
    } catch {
      if (elegida.current !== id || escena.current !== creada) return
      creada.dispose()
      escena.current = null
      setEstado('sin3d')
    }
  }

  const girar = (event: KeyboardEvent) => {
    const sentido = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    if (!sentido) return
    event.preventDefault()
    escena.current?.turn(sentido * 0.35)
  }

  const con3d = estado !== 'sin3d'

  return (
    <Reveal className={`ss-tr-vestimenta${con3d ? ' ss-tr-vestimenta--3d' : ''}`}>
      <div className="ss-tr-vestimenta__head">
        <p className="ss-intro__eyebrow">{v.eyebrow}</p>
        <h2 id="ss-tr-vestimenta-title" className="ss-tr__title">{v.title}</h2>
        <p className="ss-tr__p">{v.intro}</p>
        <p className="ss-tr-muestra">
          <span className="ss-tr-muestra__color" aria-hidden="true" />
          {v.colorNombre}
        </p>
        <div className="ss-tr-figuras" role="group" aria-label={v.figurasAria}>
          {v.figuras.map((f) => (
            <button key={f.id} type="button" aria-pressed={f.id === figura} onClick={() => void elegir(f.id as Figura)}>
              {f.nombre}
            </button>
          ))}
        </div>
      </div>

      {con3d && (
        <div ref={visor} className={`ss-tr-visor${estado === 'listo' ? ' is-ready' : ''}`}>
          <div ref={lienzo} className="ss-tr-visor__lienzo" role="group" aria-label={v.visor.aria.replace('{figura}', actual.nombre.toLowerCase())} tabIndex={0} onKeyDown={girar} />
          {!pieza && <p className="ss-tr-visor__ayuda">{estado === 'listo' ? v.visor.ayuda : v.visor.cargando}</p>}
          {pieza && <p className="ss-tr-visor__nombre" aria-live="polite">{piezas.find((p) => p.pieza === pieza)?.nombre}</p>}
          {pieza && estado === 'listo' && (
            <button type="button" className="ss-tr-visor__completo" onClick={() => setPieza(null)}>
              {v.visor.completo}
            </button>
          )}
        </div>
      )}

      <ol className={`ss-tr-piezas${piezas.length > 5 ? ' ss-tr-piezas--larga' : ''}`}>
        {piezas.map((p, i) => {
          const id = p.pieza as Pieza
          const activa = con3d && pieza === id
          const num = <span className="ss-chapter__num">{String(i + 1).padStart(2, '0')}</span>
          return (
            <li key={p.id} className={activa ? 'is-on' : undefined}>
              {!con3d && num}
              <h3>
                {con3d ? (
                  <button type="button" className="ss-tr-pieza__boton" aria-pressed={activa} onClick={() => setPieza(activa ? null : id)}>
                    {num} {p.nombre}
                  </button>
                ) : (
                  p.nombre
                )}
              </h3>
              <div className="ss-tr-pieza__texto"><p>{p.texto}</p></div>
            </li>
          )
        })}
      </ol>
    </Reveal>
  )
}
