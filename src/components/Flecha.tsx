type Dir = 'der' | 'izq' | 'ext' | 'arriba' | 'abajo'

const PATHS: Record<Dir, string> = {
  der: 'M5 12h14M13 6l6 6-6 6',
  izq: 'M19 12H5M11 6l-6 6 6 6',
  ext: 'M7 17L17 7M8 7h9v9',
  arriba: 'M12 19V5M6 11l6-6 6 6',
  abajo: 'M12 5v14M6 13l6 6 6-6',
}

/**
 * Site-wide arrow icon. By default the arrow sits in a filled circle so links
 * read clearly; `plano` draws only the arrow, for controls that already have
 * their own round frame (viewer buttons, hero buttons).
 */
export default function Flecha({ dir = 'der', plano = false }: { dir?: Dir; plano?: boolean }) {
  return (
    <span className={`flecha flecha--${dir}${plano ? ' flecha--plana' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <path d={PATHS[dir]} />
      </svg>
    </span>
  )
}
