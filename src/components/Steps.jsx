import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { steps } from '../data/site.js'
import { calm } from '../fx.js'

const ContainerScene = lazy(() => import('./ContainerScene.jsx'))

// "How an order moves": scrolling loads a shipping container, one order stage at a time.
export default function Steps() {
  const root = useRef(), progress = useRef(calm ? 0.975 : 0), bar = useRef(), lastActive = useRef(calm ? -1 : 0)
  const [active, setActive] = useState(calm ? -1 : 0)

  useLayoutEffect(() => {
    if (calm) return
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current, pin: '.cs-pin', anticipatePin: 1, start: 'top top', end: '+=420%', refreshPriority: 1,
        onUpdate: (s) => {
          progress.current = s.progress
          if (bar.current) bar.current.style.transform = `scaleX(${s.progress})`
          const next = Math.min(Math.floor(s.progress * 5), 4)
          if (next !== lastActive.current) {
            lastActive.current = next
            setActive(next)
          }
        },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section className={calm ? 'cs still' : 'cs'} ref={root}>
      <div className="cs-pin">
        <Suspense fallback={null}><ContainerScene progress={progress} /></Suspense>
        <div className="wrap cs-copy">
          <h2>How an order moves</h2>
          <ol>
            {steps.map(([title, text], i) => (
              <li key={title} className={i === active ? 'on' : i < active ? 'done' : ''}>
                <i>{i + 1}</i>
                <div><h3>{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ol>
          <span className="cs-bar"><span ref={bar} /></span>
        </div>
      </div>
    </section>
  )
}
