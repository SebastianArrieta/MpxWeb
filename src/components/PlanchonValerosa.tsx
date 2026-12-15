/**
 * Ilustración del muelle: un planchón de Valerosa Tours (techo rojo,
 * barandas blancas, casco rojo y blanco, proa naranja) atracado frente al
 * pueblo, con una canoa al lado. El bote se mece suave sobre el agua.
 */
type Props = { label: string }

const POSTES = Array.from({ length: 17 }, (_, i) => 396 + i * 26)

export default function PlanchonValerosa({ label }: Props) {
  return (
    <svg className="planchon" viewBox="0 0 1000 300" role="img" aria-label={label} preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="pl-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4e4c8" />
          <stop offset="1" stopColor="#f1c68c" />
        </linearGradient>
        <linearGradient id="pl-agua" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a7457" />
          <stop offset="1" stopColor="#5d4c38" />
        </linearGradient>
      </defs>

      {/* Cielo de la tarde */}
      <rect width="1000" height="205" fill="url(#pl-cielo)" />
      <circle cx="880" cy="70" r="34" fill="#f8d79a" opacity="0.9" />

      {/* Pueblo al fondo: tejados, la iglesia con su cúpula roja y la casona de arcos */}
      <g className="planchon__pueblo">
        <path d="M0 178 L40 160 L90 172 L120 156 L170 170 L0 170Z M520 170 L560 152 L620 168 L680 150 L740 166 L800 152 L860 168 L920 154 L1000 168 V200 H520Z" fill="#b8573d" opacity="0.55" />
        <rect x="0" y="170" width="1000" height="35" fill="#e6d6bb" />
        <path d="M0 171 H1000" stroke="#cdb995" strokeWidth="3" />
        <path d="M0 188 H1000" stroke="#d6c4a3" strokeWidth="1.5" strokeDasharray="22 8" />
        {/* iglesia */}
        <rect x="168" y="96" width="124" height="109" fill="#e8b94f" />
        <path d="M168 96 L230 70 L292 96Z" fill="#f4efe2" />
        <path d="M180 205 V120 M216 205 V120 M244 205 V120 M280 205 V120" stroke="#fbf6ea" strokeWidth="6" />
        <path d="M222 205 V176 a8 8 0 0 1 16 0 V205Z" fill="#6b4a33" />
        <rect x="206" y="40" width="44" height="56" fill="#f4efe2" />
        <path d="M220 74 v-14 a8 8 0 0 1 16 0 v14Z" fill="#6b4a33" />
        <path d="M206 42 a22 22 0 0 1 44 0Z" fill="#c2412f" />
        <path d="M222 41 a6 20 0 0 1 12 0" fill="none" stroke="#f4efe2" strokeWidth="2.5" />
        <path d="M228 20 v-10 M224 14 h8" stroke="#6b4a33" strokeWidth="2.5" strokeLinecap="round" />
        {/* casona de arcos */}
        <rect x="20" y="150" width="140" height="55" fill="#e7bd5a" />
        <path d="M14 150 L90 132 L166 150Z" fill="#b8573d" />
        {[30, 58, 86, 114].map((x) => (
          <path key={x} d={`M${x} 205 V180 a10 10 0 0 1 20 0 V205Z`} fill="#8c6236" opacity="0.75" />
        ))}
        {/* escalinata de la Albarrada */}
        <path d="M0 205 H330 L320 212 H0Z M0 212 H318 L308 219 H0Z" fill="#cfc4b2" />
      </g>

      {/* Río */}
      <rect y="205" width="1000" height="95" fill="url(#pl-agua)" />
      <g className="planchon__ondas" stroke="#cdb99a" strokeWidth="2" strokeLinecap="round" opacity="0.45">
        <path d="M40 240 h40 M150 262 h56 M300 284 h44 M520 290 h60 M760 286 h40 M900 246 h48 M60 280 h30 M940 276 h36" />
      </g>

      {/* Reflejo del planchón */}
      <g className="planchon__reflejo" opacity="0.28">
        <rect x="392" y="246" width="470" height="14" fill="#c2412f" />
        <rect x="392" y="262" width="470" height="6" fill="#f4efe2" />
      </g>

      {/* Planchón */}
      <g className="planchon__bote">
        {/* techo */}
        <path d="M372 170 H872 Q880 170 878 162 L866 150 Q622 138 382 150 L370 162 Q366 170 372 170Z" fill="#c64a3a" />
        <path d="M372 170 H872" stroke="#8f2f24" strokeWidth="4" />
        {[430, 500, 570, 640, 710, 780].map((x) => (
          <path key={x} d={`M${x} 147 l50 -2 v4 l-50 2Z`} fill="#2f3f57" />
        ))}
        {/* cabina abierta */}
        <rect x="386" y="172" width="434" height="44" fill="#5a3b2b" opacity="0.32" />
        {POSTES.map((x) => (
          <rect key={x} x={x} y="170" width="3.5" height="48" fill="#fbf7ee" />
        ))}
        <path d="M386 198 H820 M386 207 H820" stroke="#fbf7ee" strokeWidth="2.5" />
        {/* salvavidas */}
        <circle cx="610" cy="203" r="6" fill="none" stroke="#e2572b" strokeWidth="4" />
        {/* proa naranja */}
        <path d="M820 172 H866 Q872 172 872 178 V216 H820Z" fill="#e2572b" />
        <rect x="830" y="180" width="30" height="16" rx="2" fill="#2f3f57" opacity="0.75" />
        {/* casco */}
        <path d="M380 216 H862 Q878 216 878 226 L872 238 H392 Q380 236 380 226Z" fill="#c2412f" />
        <path d="M380 216 H862 Q872 216 875 222 H380Z" fill="#fbf7ee" />
        <path d="M382 232 H872" stroke="#8f2f24" strokeWidth="2" opacity="0.6" />
      </g>

      {/* Canoa al lado */}
      <g className="planchon__canoa">
        <path d="M630 258 Q770 282 920 256 L914 270 Q770 290 640 270Z" fill="#b53a2c" />
        <path d="M632 258 Q770 280 918 256 L912 262 Q770 284 638 264Z" fill="#4a3426" opacity="0.55" />
        <path d="M630 258 Q770 282 920 256" stroke="#fbf7ee" strokeWidth="3" fill="none" />
        {[680, 720, 760, 800, 840, 880].map((x) => (
          <path key={x} d={`M${x} ${268 - (x - 775) * (x - 775) * 0.0006} v-6`} stroke="#fbf7ee" strokeWidth="2" opacity="0.7" />
        ))}
      </g>

      {/* Amarre al muelle */}
      <path d="M330 206 Q356 214 386 214" stroke="#6b4a33" strokeWidth="2" fill="none" />
    </svg>
  )
}
