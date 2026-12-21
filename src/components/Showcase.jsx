import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { categories, img } from '../data/site.js'

const picks = ['cardamom', 'brass', 'areca', 'blockprint', 'turmeric', 'jute']
const all = categories.flatMap((c) => c.products.map((p) => ({ ...p, line: c.id })))

// Expanding panels: a row on desktop, a tap-to-open stack on phones.
export default function Showcase() {
  const [active, setActive] = useState(0), [touched, setTouched] = useState(false), box = useRef()
  useEffect(() => {
    if (touched || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let seen = false
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting }); io.observe(box.current)
    const t = setInterval(() => seen && setActive((a) => (a + 1) % picks.length), 3800)
    return () => { clearInterval(t); io.disconnect() }
  }, [touched])
  const open = (i) => { setTouched(true); setActive(i) }
  return (
    <div className="wrap panels" ref={box}>
      {picks.map((id, i) => {
        const p = all.find((a) => a.image === id), on = i === active
        return (
          <article key={id} className={on ? 'on' : ''} onPointerEnter={(e) => e.pointerType === 'mouse' && open(i)}>
            <img src={img(id)} alt="" decoding="async" />
            <button aria-expanded={on} onClick={() => open(i)}>{p.name}</button>
            <div inert={!on}>
              <h3>{p.name}</h3><p>{p.detail}</p>
              <Link className="btn btn-gold" to={`/contact?product=${encodeURIComponent(p.name)}`}>Enquire</Link>
            </div>
          </article>
        )
      })}
    </div>
  )
}
