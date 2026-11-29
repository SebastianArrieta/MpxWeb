/**
 * Sombra de una procesión momposina proyectada sobre una pared encalada.
 * El paso se mece con el "vaivén" de los cargueros solo mientras suena una
 * marcha; en pausa, la procesión se detiene.
 *
 * Todo es SVG + CSS (ver .procesion-sombra en marchas.css). Las figuras se
 * construyen con helpers para que sea fácil ajustar proporciones.
 */
type Props = {
  state: 'idle' | 'playing' | 'paused'
  label: string
}

const GROUND = 230

/** Silueta de una persona de túnica vista de lado (mira a la derecha). */
function Persona({ x, h = 78, lean = 0 }: { x: number; h?: number; lean?: number }) {
  const sh = GROUND - h * 0.8 // hombros
  const head = GROUND - h * 0.9
  const r = h * 0.075
  return (
    <g transform={lean ? `rotate(${lean} ${x} ${GROUND})` : undefined}>
      <path
        d={`M${x - 12} ${GROUND} C${x - 10} ${GROUND - 22} ${x - 9} ${sh + 16} ${x - 7} ${sh + 4}
            Q${x - 5} ${sh - 2} ${x + 1} ${sh - 2} Q${x + 7} ${sh - 2} ${x + 8} ${sh + 5}
            C${x + 9} ${sh + 18} ${x + 11} ${GROUND - 24} ${x + 13} ${GROUND} Z`}
      />
      <path d={`M${x - 2} ${sh - 1} q3 -4 6 -2 l-1 4z`} />
      <circle cx={x + 1} cy={head} r={r} />
    </g>
  )
}

export default function ProcesionSombra({ state, label }: Props) {
  // Carguero: personas bajo las andas, con el brazo sobre la vara.
  const cargueros = [314, 352, 390, 470, 508, 546]
  const varaY = GROUND - 64

  // Nazareno con la cruz (encima del paso).
  const fx = 430
  const base = 138
  const T = { x: fx + 36, y: 44 } // extremo superior de la cruz
  const F = { x: fx - 56, y: base - 2 } // pie de la cruz, apoyado atrás
  const P = { x: T.x + (F.x - T.x) * 0.2, y: T.y + (F.y - T.y) * 0.2 }
  const len = Math.hypot(F.x - T.x, F.y - T.y)
  const px = (F.y - T.y) / len
  const py = -(F.x - T.x) / len

  return (
    <div className={`procesion-sombra is-${state}`} role="img" aria-label={label}>
      <svg viewBox="0 0 1000 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="ps-luz" cx="0.5" cy="0.15" r="0.75">
            <stop offset="0" stopColor="#f7e2b6" />
            <stop offset="0.45" stopColor="#e9cf9c" />
            <stop offset="1" stopColor="#7a5a35" />
          </radialGradient>
          <linearGradient id="ps-suelo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5b4126" />
            <stop offset="1" stopColor="#2a1c10" />
          </linearGradient>
        </defs>

        {/* Pared encalada iluminada por un farol */}
        <rect width="1000" height="260" fill="url(#ps-luz)" />
        <g className="ps-fachada">
          {/* Ventanas con rejas y una puerta en arco, muy tenues */}
          {[90, 330, 690, 900].map((wx) => (
            <g key={wx}>
              <rect x={wx} y="70" width="54" height="92" rx="2" />
              {[0, 1, 2, 3, 4].map((i) => (
                <line key={i} x1={wx + 9 + i * 9} y1="70" x2={wx + 9 + i * 9} y2="162" />
              ))}
            </g>
          ))}
          <path d="M520 230 V120 Q560 78 600 120 V230" />
          <line x1="0" y1="40" x2="1000" y2="40" />
        </g>

        {/* Procesión (sombra) */}
        <g className="ps-sombra">
          <g className="ps-avance">
            {/* Banda (detrás del paso) */}
            <g className="ps-banda">
              <g className="ps-musico">
                <Persona x={70} h={76} />
                <circle cx={84} cy={GROUND - 48} r={17} />
              </g>
              <g className="ps-musico ps-musico--b">
                <Persona x={128} h={76} />
                <path d={`M120 ${GROUND - 62} q-4 -26 14 -34 q16 -6 22 8 l-8 4 q-4 -8 -12 -4 q-8 6 -4 26z`} />
                <circle cx={150} cy={GROUND - 92} r={12} />
              </g>
              <g className="ps-musico">
                <Persona x={186} h={76} />
                <path d={`M192 ${GROUND - 66} l30 -6 l2 -6 l12 -2 l-2 18 l-12 -4 l-30 4z`} />
              </g>
              <g className="ps-musico ps-musico--b">
                <Persona x={244} h={76} />
                <path d={`M250 ${GROUND - 64} l44 -4 l0 5 l-44 4z M276 ${GROUND - 66} l0 12 l18 -1 l0 -12z`} />
              </g>
            </g>

            {/* Paso: andas + nazareno, con su vaivén */}
            <g className="ps-carga">
              {cargueros.map((cx, i) => (
                <g key={cx} className={`ps-carguero${i % 2 ? ' ps-carguero--b' : ''}`}>
                  <Persona x={cx} h={78} />
                  <path d={`M${cx + 3} ${GROUND - 56} q6 -4 7 -12 l5 0 q-1 11 -9 16z`} />
                </g>
              ))}
              <g className="ps-paso">
                {/* Varas de las andas */}
                <rect x="282" y={varaY - 3} width="296" height="7" rx="3" />
                {/* Tablero y faldón */}
                <path d={`M298 ${base} H562 V${base + 14} H298 Z`} />
                <path
                  d={`M298 ${base + 14} H562 V${base + 22}
                      q-11 6 -22 0 q-11 6 -22 0 q-11 6 -22 0 q-11 6 -22 0 q-11 6 -22 0 q-11 6 -22 0
                      q-11 6 -22 0 q-11 6 -22 0 q-11 6 -22 0 q-11 6 -22 0 q-11 6 -22 0 q-11 6 -22 0 Z`}
                />
                {/* Flores sobre el tablero */}
                {[306, 318, 330, 342, 354, 366, 494, 506, 518, 530, 542, 554].map((x, i) => (
                  <circle key={x} cx={x} cy={base - 3 - (i % 3) * 2} r={6 + (i % 2)} />
                ))}
                {[310, 550].map((x) => (
                  <g key={x}>
                    <rect x={x - 1.5} y={base - 26} width="3" height="24" />
                    {[[0, -40], [-7, -34], [7, -34], [-4, -27], [4, -27], [0, -31]].map(([dx, dy], i) => (
                      <circle key={i} cx={x + dx} cy={base + dy} r={5} />
                    ))}
                  </g>
                ))}
                {/* Nazareno: túnica, cabeza y aureola */}
                <path
                  d={`M${fx - 22} ${base} C${fx - 20} ${base - 30} ${fx - 16} 96 ${fx - 8} 80
                      Q${fx - 2} 70 ${fx + 6} 72 Q${fx + 14} 76 ${fx + 14} 88
                      C${fx + 16} 106 ${fx + 22} ${base - 26} ${fx + 26} ${base} Z`}
                />
                <circle cx={fx + 6} cy={64} r={9} />
                <circle className="ps-aureola" cx={fx + 6} cy={63} r={15} />
                {/* Brazos hacia la cruz */}
                <path d={`M${fx + 8} 84 q10 -2 16 -14 l5 3 q-6 15 -20 17z`} />
                {/* Cruz sobre el hombro */}
                <line className="ps-cruz" x1={T.x} y1={T.y} x2={F.x} y2={F.y} />
                <line className="ps-cruz" x1={P.x - px * 11} y1={P.y - py * 11} x2={P.x + px * 11} y2={P.y + py * 11} />
              </g>
            </g>

            {/* Cruz guía al frente */}
            <g className="ps-guia">
              <Persona x={650} h={80} />
              <line className="ps-asta" x1={660} y1={GROUND - 66} x2={660} y2={58} />
              <line className="ps-asta" x1={646} y1={80} x2={674} y2={80} />
            </g>
          </g>
        </g>

        {/* Andén */}
        <rect y={GROUND} width="1000" height={260 - GROUND} fill="url(#ps-suelo)" />
      </svg>
    </div>
  )
}
