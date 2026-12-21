import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { calm, lenis } from '../fx.js'
import { categories, img } from '../data/site.js'
import PageHead from '../components/PageHead.jsx'
import Filters from '../components/Filters.jsx'

// One tile per unique image.
const shots = [...new Map(
  categories.flatMap((c) => c.products.map((p) => [p.image, { src: p.image, name: p.name, line: c.id }])).reverse(),
).values()].reverse()

export default function Gallery() {
  const [line, setLine] = useState('all')
  const [index, setIndex] = useState(null)
  const dialog = useRef(null), touch = useRef(0)
  const list = shots.filter((s) => line === 'all' || s.line === line)
  const current = index === null ? null : list[index]
  const move = (d) => setIndex((i) => (i + d + list.length) % list.length)

  useEffect(() => {
    if (current && !dialog.current.open) { lenis?.stop(); dialog.current.showModal() }
  }, [current])

  useLayoutEffect(() => {
    if (calm) return
    const ctx = gsap.context(() => {
      gsap.from('.masonry button', { y: 28, opacity: 0, duration: .75, stagger: .04, ease: 'power3.out', clearProps: 'transform,opacity' })
      gsap.utils.toArray('.masonry img').forEach((im, i) => gsap.fromTo(im, { scale: 1.16, yPercent: -(3 + i % 3 * 2) }, { yPercent: 3 + i % 3 * 2, ease: 'none', scrollTrigger: { trigger: im.parentNode, scrub: true } }))
    })
    return () => ctx.revert()
  }, [line])

  return (
    <>
      <PageHead image="blockprint" title="Gallery" text="A close look at the materials and produce we handle." />
      <Filters label="Filter gallery">
        <button aria-pressed={line === 'all'} onClick={() => setLine('all')}>Everything</button>
        {categories.map((c) => (
          <button key={c.id} aria-pressed={line === c.id} onClick={() => setLine(c.id)}>{c.short}</button>
        ))}
      </Filters>
      <section className="section">
        <div className="wrap masonry">
          {list.map((s, i) => (
            <button key={s.src} onClick={() => setIndex(i)} className={`shape-${i % 3}`}>
              <img src={img(s.src)} alt={s.name} loading="lazy" decoding="async" />
              <span>{s.name}</span>
            </button>
          ))}
        </div>
      </section>
      <dialog ref={dialog} className="lightbox" data-lenis-prevent onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
        onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) move(d < 0 ? 1 : -1) }} onClose={() => { setIndex(null); lenis?.start() }}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1) }}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        {current && (
          <>
            <img src={img(current.src)} alt={current.name} />
            <div>
              <p>{current.name}</p>
              <button onClick={() => move(-1)}>Previous</button>
              <button onClick={() => move(1)}>Next</button>
              <button onClick={() => dialog.current.close()}>Close</button>
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
