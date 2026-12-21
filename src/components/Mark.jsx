import { MARK_TILES, MARK_VIEWBOX } from '../data/mark.js'

export default function Mark({ className = '' }) {
  return (
    <svg className={`mark ${className}`} viewBox={MARK_VIEWBOX} aria-hidden="true">
      <defs>
        <linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="60" y1="40" x2="300" y2="310">
          <stop offset="0" stopColor="#f3d788" />
          <stop offset=".5" stopColor="#c9983f" />
          <stop offset="1" stopColor="#ecca74" />
        </linearGradient>
      </defs>
      {MARK_TILES.map((t, i) => <path key={i} d={t.d} fill="url(#gold)" />)}
    </svg>
  )
}

export function Brand() {
  return (
    <span className="brand">
      <Mark />
      <span><b>Ketharti</b><small>Ventures Pvt. Ltd.</small></span>
    </span>
  )
}
