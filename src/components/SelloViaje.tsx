import { useId } from 'react'

/** Sello de pasaporte para la Guía práctica: aro doble con texto curvo y un ícono. */
type Props = { tema: string; label: string; pie?: string; tono?: 'teja' | 'rio' | 'ocre'; giro?: number }

// Íconos de trazo en un cuadro de 48 × 48, centrados en (24, 24)
const ICONOS: Record<string, string> = {
  clima:
    'M24 15a9 9 0 1 0 0.01 0Z M24 4v5 M24 39v5 M4 24h5 M39 24h5 M9.9 9.9l3.5 3.5 M34.6 34.6l3.5 3.5 M9.9 38.1l3.5-3.5 M34.6 13.4l3.5-3.5',
  fechas: 'M9 13h30v26H9Z M9 20h30 M16 9v7 M32 9v7 M15 26h3 M23 26h3 M31 26h3 M15 32h3 M23 32h3',
  comida: 'M8 27h32a16 12 0 0 1 -32 0Z M24 12c-3 3 3 5 0 9 M17 14c-2 2 2 4 0 7 M31 14c-2 2 2 4 0 7',
  dinero: 'M7 15h34v18H7Z M24 19a5 5 0 1 0 0.01 0Z M11 19v10 M37 19v10',
  moverse:
    'M13 32a6 6 0 1 0 0.01 0Z M35 32a6 6 0 1 0 0.01 0Z M13 38l8-13h11l3 13 M21 25l-3-6h-4 M32 25l-2-7h5 M21 25l6 13',
  salud: 'M6 30c4 4 32 4 36 0c-3-2-7-2-9-2 M15 28c0-9 4-14 9-14s9 5 9 14 M16 24c5 2 11 2 16 0',
  naturaleza: 'M6 24c6 6 30 6 36 0 M8 24h32 M30 12l-9 20 M6 34c3-2 6-2 9 0s6 2 9 0 6-2 9 0 6 2 9 0',
}

export default function SelloViaje({ tema, label, pie = 'Mompox', tono = 'teja', giro = -8 }: Props) {
  const id = useId().replace(/:/g, '')
  const arriba = `sa${id}`
  const abajo = `sb${id}`
  return (
    <svg
      className={`sello-viaje sello-viaje--${tono}`}
      viewBox="0 0 120 120"
      style={{ transform: `rotate(${giro}deg)` }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <path id={arriba} d="M22 60a38 38 0 0 1 76 0" />
        <path id={abajo} d="M18 60a42 42 0 0 0 84 0" />
      </defs>
      <circle cx="60" cy="60" r="55" fill="none" strokeWidth="3" />
      <circle cx="60" cy="60" r="48" fill="none" strokeWidth="1.2" />
      <text className="sello-viaje__txt">
        <textPath href={`#${arriba}`} startOffset="50%" textAnchor="middle">{label.toUpperCase()}</textPath>
      </text>
      <text className="sello-viaje__txt sello-viaje__txt--pie">
        <textPath href={`#${abajo}`} startOffset="50%" textAnchor="middle">★ {pie.toUpperCase()} ★</textPath>
      </text>
      <g transform="translate(35 35) scale(1.04)" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={ICONOS[tema] ?? ICONOS.clima} />
      </g>
    </svg>
  )
}
