import { useId } from 'react'

/**
 * Vela de procesión que se consume según el avance de la marcha.
 * `progress` va de 0 (vela entera) a 1 (consumida). `lit` enciende la llama;
 * `smoke` muestra un hilo de humo (vela recién apagada).
 */
type Props = {
  progress: number
  lit: boolean
  smoke?: boolean
  size?: 'lg' | 'sm'
  className?: string
}

const TOP_FULL = 46 // y del tope de la vela entera
const TOP_EMPTY = 170 // y del tope cuando está consumida
const BASE = 196 // y de la base (sobre el candelero)

export default function Vela({ progress, lit, smoke = false, size = 'lg', className = '' }: Props) {
  const p = Math.min(1, Math.max(0, progress))
  const top = TOP_FULL + (TOP_EMPTY - TOP_FULL) * p
  const height = BASE - top
  const flameY = top - 2
  // ids únicos: puede haber varias velas en la página (sección + mini reproductor)
  const uid = useId().replace(/:/g, '')
  const id = (name: string) => `${name}-${uid}`

  return (
    <svg
      className={`vela vela--${size}${lit ? ' is-lit' : ''}${smoke ? ' has-smoke' : ''} ${className}`}
      viewBox="0 0 80 240"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id('vela-cera')} x1="0" x2="1">
          <stop offset="0" stopColor="#e9dcc2" />
          <stop offset="0.45" stopColor="#fbf4e4" />
          <stop offset="1" stopColor="#d8c6a2" />
        </linearGradient>
        <radialGradient id={id('vela-halo')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="#f2a93b" stopOpacity="0.22" />
          <stop offset="1" stopColor="#f2a93b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('vela-llama')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#c2410c" />
          <stop offset="0.35" stopColor="#f59e0b" />
          <stop offset="0.8" stopColor="#fde68a" />
          <stop offset="1" stopColor="#fffbeb" />
        </linearGradient>
        <linearGradient id={id('vela-oro')} x1="0" x2="1">
          <stop offset="0" stopColor="#8a5a12" />
          <stop offset="0.5" stopColor="#e3b24f" />
          <stop offset="1" stopColor="#8a5a12" />
        </linearGradient>
      </defs>

      {/* Halo de luz */}
      <circle className="vela__halo" cx="40" cy={flameY - 10} r="38" fill={`url(#${id('vela-halo')})`} />

      {/* Cera */}
      <rect x="26" y={top} width="28" height={height} rx="3" fill={`url(#${id('vela-cera')})`} />
      {/* Chorreados de cera */}
      <path
        d={`M30 ${top + 1} q2 10 0 18 q-2 5 2 6 q3 -1 2 -7 q-1 -9 0 -17z M47 ${top + 1} q1 6 -1 11 q-1 4 2 4 q2 -1 1 -5 q-1 -5 0 -10z`}
        fill="#f6ecd6"
        opacity="0.9"
      />
      <ellipse cx="40" cy={top} rx="14" ry="3" fill="#f3e6cb" />
      {/* Pabilo */}
      <path d={`M40 ${top} v-7`} stroke="#2b1d12" strokeWidth="1.6" strokeLinecap="round" />

      {/* Llama */}
      <g className="vela__llama" style={{ transformOrigin: `40px ${flameY}px` }}>
        <path
          d={`M40 ${flameY - 30} C47 ${flameY - 17} 49 ${flameY - 8} 40 ${flameY} C31 ${flameY - 8} 33 ${flameY - 17} 40 ${flameY - 30}z`}
          fill={`url(#${id('vela-llama')})`}
        />
        <path
          d={`M40 ${flameY - 14} C43 ${flameY - 8} 43 ${flameY - 3} 40 ${flameY} C37 ${flameY - 3} 37 ${flameY - 8} 40 ${flameY - 14}z`}
          fill="#fff7e0"
          opacity="0.9"
        />
      </g>

      {/* Humo */}
      <path
        className="vela__humo"
        d={`M40 ${flameY - 6} c-6 -10 6 -16 0 -26 c-6 -10 6 -16 0 -26`}
        fill="none"
        stroke="#d6cfc4"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Candelero de bronce */}
      <path d="M18 196 h44 l-4 8 h-36z" fill={`url(#${id('vela-oro')})`} />
      <path d="M36 204 h8 v16 h-8z" fill={`url(#${id('vela-oro')})`} />
      <ellipse cx="40" cy="226" rx="22" ry="6" fill={`url(#${id('vela-oro')})`} />
      <path d="M22 226 q18 10 36 0" stroke="#5c3b0b" strokeWidth="1" fill="none" opacity="0.6" />
    </svg>
  )
}
