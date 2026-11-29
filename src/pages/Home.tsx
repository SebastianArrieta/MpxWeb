import { useMemo, useRef } from 'react'
import { Link } from '../components/LocaleLink'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import AudiencePrompt from '../components/AudiencePrompt'
import { useApp } from '../context/AppContext'
import Reveal from '../components/Reveal'
import { mediaUrl } from '../helpers/mediaUrl'
import Filigrana from '../components/Filigrana'

const mompoxHero = 'media/images/hero-mompox.jpg'

function WordReveal({ text, delay = 0 }: { text: string; delay?: number }) {
  const words = text.split(' ')
  return (
    <span className="word-reveal" aria-label={text}>
      {words.map((word, i) => (
        <motion.span
          key={`${word}-${i}`}
          aria-hidden="true"
          className="word-reveal__word"
          initial={{ opacity: 0, y: '0.45em' }}
          animate={{ opacity: 1, y: '0em' }}
          transition={{ duration: 0.75, delay: delay + i * 0.09, ease: [0.22, 1, 0.36, 1] }}
        >
          {word}{i < words.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </span>
  )
}

function parseRecognition(badge: string): { title: string; issuer?: string } {
  const parts = badge.split(' — ')
  if (parts.length === 2) {
    return { title: parts[0].trim(), issuer: parts[1].trim() }
  }
  return { title: badge }
}


type Portada = ReturnType<typeof useApp>['labels']['inicio']['portada']
type Capitulo = Portada['capitulos'][number]

/** Días (calendario) entre hoy y una fecha AAAA-MM-DD. */
function diasHasta(iso: string, hoy: Date) {
  const [y, m, d] = iso.split('-').map(Number)
  const a = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  return Math.round((Date.UTC(y, m - 1, d) - a) / 86400000)
}

/** Línea viva del hero: cuánto falta para la próxima fiesta del pueblo. */
function Proximo({ portada }: { portada: Portada }) {
  const info = useMemo(() => {
    const hoy = new Date()
    for (const ev of portada.eventos) {
      const n = diasHasta(ev.inicio, hoy)
      const fin = diasHasta(ev.fin, hoy)
      if (fin < 0) continue
      const plantilla = n > 1 ? portada.proximo.antes : n === 1 ? portada.proximo.manana : portada.proximo.durante
      return { ev, texto: plantilla.replace('{n}', String(n)).replace('{evento}', ev.nombre), activo: n <= 0 }
    }
    return null
  }, [portada])
  if (!info) return null
  return (
    <Link to={info.ev.to} className={`portada-proximo${info.activo ? ' is-activo' : ''}`}>
      <span className="portada-proximo__punto" aria-hidden="true" />
      <span className="portada-proximo__texto">{info.texto}</span>
      <span className="portada-proximo__fechas">{info.ev.fechas}</span>
      <span aria-hidden="true">→</span>
    </Link>
  )
}

/** Un capítulo de la portada: foto grande que se acerca al entrar y texto al lado. */
function CapituloBloque({ c, i }: { c: Capitulo; i: number }) {
  const ref = useRef<HTMLElement | null>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['-6%', '6%'])
  const num = String(i + 1).padStart(2, '0')
  const variante = i === 0 ? 'panorama' : c.id === 'fe' ? 'noche' : i % 2 ? 'derecha' : 'izquierda'
  return (
    <section ref={ref} id={`capitulo-${c.id}`} className={`capitulo capitulo--${variante}`} aria-labelledby={`cap-${c.id}`}>
      <div className="capitulo__media">
        <motion.img
          src={mediaUrl(c.image)}
          alt={c.alt}
          loading="lazy"
          decoding="async"
          style={{ y }}
          initial={reduce ? false : { scale: 1.12, opacity: 0.4 }}
          whileInView={{ scale: 1.04, opacity: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <div className="capitulo__copy">
        <Reveal y={20}>
          <p className="capitulo__eyebrow">
            <span className="capitulo__num" aria-hidden="true">{num}</span>
            {c.eyebrow}
          </p>
        </Reveal>
        <Reveal delay={0.08} y={20}>
          <h2 id={`cap-${c.id}`} className="capitulo__title">{c.title}</h2>
        </Reveal>
        <Reveal delay={0.16} y={20}>
          <p className="capitulo__text">{c.text}</p>
        </Reveal>
        <Reveal delay={0.24} y={20} className="capitulo__links">
          {c.links.map((l, k) => (
            <Link key={l.to} to={l.to} className={k === 0 ? 'capitulo__link capitulo__link--main' : 'capitulo__link'}>
              {l.label}
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

export default function Home() {
  const { labels } = useApp()
  const heroRef = useRef<HTMLElement | null>(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const imgY = useTransform(scrollYProgress, [0, 1], ['0%', '12%'])
  const overlayOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.4])

  const portada = labels.inicio.portada

  return (
    <div className="page home">
      <section className="hero hero--cinematic" ref={heroRef} style={{ position: 'relative' }}>
        <motion.div className="hero__backdrop" style={{ y: imgY }}>
          <img
            src={mediaUrl(mompoxHero)}
            alt={labels.site.fullName}
            loading="eager"
            decoding="async"
          />
        </motion.div>
        <div className="hero__shade" aria-hidden="true" />
        <motion.div className="hero__overlay" style={{ opacity: overlayOpacity }}>
          <motion.p
            className="hero__eyebrow"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            {labels.inicio.eyebrow}
          </motion.p>
          <h1 className="hero__title">
            <WordReveal text={labels.site.name} delay={0.18} />
          </h1>
          <motion.p
            className="hero__slogan"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            {labels.site.slogan}
          </motion.p>
          <motion.p
            className="hero__lead"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            {labels.inicio.heroLead}
          </motion.p>
          <motion.div
            className="hero__actions"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.82, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link to="/mapa" className="btn btn--primary">
              {labels.inicio.ctaMapa}
              <span className="btn__arrow" aria-hidden="true">→</span>
            </Link>
            <Link to="/tours" className="btn btn--ghost">
              {labels.inicio.ctaTours}
            </Link>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 1, ease: [0.22, 1, 0.36, 1] }}
          >
            <Proximo portada={portada} />
          </motion.div>
        </motion.div>
        <div className="hero__scroll-cue" aria-hidden="true">
          <span className="hero__scroll-dot" />
          <span className="hero__scroll-line" />
        </div>
      </section>

      <section className="trust-strip" aria-label={labels.inicio.reconocimientos.join(', ')}>
        <ul>
          {labels.inicio.reconocimientos.map((badge, i) => {
            const { title, issuer } = parseRecognition(badge)
            return (
              <li key={badge} className="trust-strip__cell">
                <Reveal delay={i * 0.06} y={8} className="trust-strip__item">
                  <span className="trust-strip__seal" aria-hidden="true">✦</span>
                  <span className="trust-strip__text">
                    <strong className="trust-strip__title">{title}</strong>
                    {issuer ? <span className="trust-strip__issuer">{issuer}</span> : null}
                  </span>
                </Reveal>
              </li>
            )
          })}
        </ul>
      </section>

      <AudiencePrompt />

      <section className="portada-manifiesto" aria-labelledby="portada-manifiesto-title">
        <Reveal>
          <p className="portada-manifiesto__eyebrow">{portada.manifiestoEyebrow}</p>
          <h2 id="portada-manifiesto-title" className="portada-manifiesto__title">
            {labels.inicio.introTitle}
          </h2>
          <Filigrana className="portada-filigrana" width={240} />
          <p className="portada-manifiesto__lead">{labels.inicio.introLead}</p>
        </Reveal>
      </section>

      <div className="portada-capitulos" aria-label={portada.capitulosTitle}>
        {portada.capitulos.map((c, i) => (
          <CapituloBloque key={c.id} c={c} i={i} />
        ))}
      </div>

      <section className="portada-planea" aria-labelledby="portada-planea-title">
        <Reveal className="portada-planea__head">
          <p className="portada-planea__eyebrow">{portada.planeaEyebrow}</p>
          <h2 id="portada-planea-title" className="portada-planea__title">{portada.planeaTitle}</h2>
        </Reveal>
        <div className="portada-bento">
          {portada.planea.map((item, i) => {
            const image = 'image' in item ? (item as { image?: string }).image : undefined
            return (
              <Reveal key={item.to} delay={i * 0.05} className={`portada-bento__cell portada-bento__cell--${i + 1}`}>
                <Link to={item.to} className={`bento${image ? ' bento--foto' : ' bento--texto'}`}>
                  {image ? (
                    <span className="bento__img">
                      <img src={mediaUrl(image)} alt="" loading="lazy" decoding="async" />
                    </span>
                  ) : (
                    <Filigrana className="bento__filigrana" width={140} />
                  )}
                  <span className="bento__copy">
                    <strong className="bento__title">{item.label}</strong>
                    <span className="bento__hint">{item.hint}</span>
                  </span>
                  <span className="bento__arrow" aria-hidden="true">→</span>
                </Link>
              </Reveal>
            )
          })}
        </div>
      </section>

      <section className="portada-cierre" aria-labelledby="portada-cierre-title">
        <Reveal>
          <Filigrana className="portada-filigrana" width={260} />
          <p className="portada-cierre__eyebrow">{labels.site.fullName}</p>
          <h2 id="portada-cierre-title" className="portada-cierre__title">{labels.site.slogan}</h2>
          <p className="portada-cierre__lead">{portada.cierreLead}</p>
          <div className="portada-cierre__actions">
            <Link to="/mapa" className="btn btn--primary">
              {labels.inicio.ctaMapa}
              <span className="btn__arrow" aria-hidden="true">→</span>
            </Link>
            <Link to="/historia" className="btn btn--ghost portada-cierre__ghost">
              {labels.inicio.ctaHistoria}
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
