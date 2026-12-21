import { useEffect, useRef } from 'react'
import { img } from '../data/site.js'
import { calm, lenis } from '../fx.js'

// A 3D ring of images: turns on its own, faster with scroll, and can be dragged.
export default function Ring({ shots, onPick }) {
  const stage = useRef(), spin = useRef()
  useEffect(() => {
    let angle = 0, speed = 0, last = null, moved = 0, seen = true, raf
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting }); io.observe(stage.current)
    const down = (e) => { last = e.clientX; moved = 0 }
    const move = (e) => {
      if (last === null) return
      const d = e.clientX - last
      last = e.clientX; moved += Math.abs(d); speed = d * 0.14; angle += d * 0.18
    }
    const up = () => { last = null }
    const click = (e) => { if (moved > 8) { e.preventDefault(); e.stopPropagation() } }
    const el = stage.current
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up)
    addEventListener('pointercancel', up); el.addEventListener('click', click, true)
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!seen || !spin.current) return
      if (last === null) { angle += speed + (calm ? 0 : 0.07 + (lenis?.velocity || 0) * 0.02); speed *= 0.94 }
      spin.current.style.transform = `translateZ(calc(var(--radius3d) * -1)) rotateY(${angle}deg)`
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf); io.disconnect()
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up)
      el.removeEventListener('pointerdown', down); el.removeEventListener('click', click, true)
    }
  }, [])
  return (
    <div className="ring3d" ref={stage}>
      <div ref={spin}>
        {shots.map((s, i) => (
          <button key={s.src} style={{ '--a': `${(360 / shots.length) * i}deg` }} onClick={() => onPick(i)}>
            <img src={img(s.src)} alt={s.name} draggable="false" />
          </button>
        ))}
      </div>
    </div>
  )
}
