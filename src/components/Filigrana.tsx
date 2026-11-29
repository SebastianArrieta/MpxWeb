/**
 * Adorno de filigrana momposina: espirales de hilo que se abren a ambos lados
 * de un rombo central, como los aretes y broches que tejen los orfebres.
 * Se dibuja con trazo (currentColor), así toma el color del contexto.
 */
type Props = {
  className?: string
  /** Ancho visual en px (la altura se calcula). */
  width?: number
}

// Una mitad del adorno (lado derecho); la otra es su espejo.
const MITAD = [
  // hilo principal que sale del centro
  'M14 20 C30 20 38 8 52 8 C66 8 70 20 62 26 C55 31 47 25 51 19 C54 15 60 17 59 21',
  // segunda espiral, más abierta
  'M14 20 C30 20 42 34 60 32 C80 30 86 14 100 14 C112 14 116 26 108 30 C101 33 96 27 100 23',
  // hilo que se adelgaza hacia el extremo
  'M100 14 C118 14 126 20 150 20',
  // rizos pequeños sobre el hilo
  'M72 12 C76 4 86 4 86 10 C86 14 80 14 80 11',
  'M78 31 C82 38 92 38 92 33 C92 29 86 29 86 32',
  // perlitas (granulado)
  'M120 18.5 a1.5 1.5 0 1 0 0.1 0',
  'M132 18.5 a1.5 1.5 0 1 0 0.1 0',
  'M142 18.5 a1.2 1.2 0 1 0 0.1 0',
]

export default function Filigrana({ className, width = 220 }: Props) {
  return (
    <svg
      className={className}
      viewBox="-152 0 304 40"
      width={width}
      height={(width * 40) / 304}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <g>
        {MITAD.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g transform="scale(-1 1)">
        {MITAD.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {/* Rombo central con su perla */}
      <path d="M0 9 L11 20 L0 31 L-11 20 Z" />
      <path d="M0 14 L6 20 L0 26 L-6 20 Z" />
      <circle cx="0" cy="20" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  )
}
