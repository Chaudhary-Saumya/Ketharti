import { useLayoutEffect, useRef } from 'react'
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
  const titleRef = useRef(null)
  const subRef = useRef(null)

  // Lock the exact left and right edges of "Ketharti" and "Ventures Pvt. Ltd."
  // across every browser, OS, zoom level, and font load.
  useLayoutEffect(() => {
    const title = titleRef.current
    const sub = subRef.current
    if (!title || !sub) return

    let alive = true
    const align = () => {
      if (!alive) return
      sub.style.letterSpacing = '0px'
      sub.style.marginRight = '0px'
      const text = sub.textContent || ''
      if (text.length < 2) return
      const targetW = title.getBoundingClientRect().width
      const naturalW = sub.getBoundingClientRect().width
      if (!targetW || !naturalW) return
      const gap = (targetW - naturalW) / (text.length - 1)
      const clamped = Math.max(-0.3, Math.min(gap, 8))
      sub.style.letterSpacing = `${clamped.toFixed(3)}px`
      // Remove trailing letter-spacing after the final glyph so the right edge sits flush.
      sub.style.marginRight = `${(-clamped).toFixed(3)}px`
    }

    align()
    document.fonts?.ready.then(align)
    const ro = new ResizeObserver(align)
    ro.observe(title)
    window.addEventListener('resize', align)
    return () => {
      alive = false
      ro.disconnect()
      window.removeEventListener('resize', align)
    }
  }, [])

  return (
    <span className="brand">
      <Mark />
      <span className="brand-copy">
        <b ref={titleRef}>Ketharti</b>
        <small ref={subRef}>Ventures Pvt. Ltd.</small>
      </span>
    </span>
  )
}
