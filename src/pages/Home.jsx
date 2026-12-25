import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import Hero3D from '../components/Hero3D.jsx'
import Globe from '../components/Globe.jsx'
import Showcase from '../components/Showcase.jsx'
import Steps from '../components/Steps.jsx'
import Faq from '../components/Faq.jsx'
import { SLOTS } from '../data/heroSlots.js'
import { calm } from '../fx.js'
import { categories, documents, faqs, img } from '../data/site.js'

const Btn = ({ to, kind, children }) => <Link to={to} className={`btn ${kind}`}><span>{children}</span></Link>
const statement = "From the heart of Bharat to markets around the world, we source, verify, package and deliver India's finest products through reliable global logistics."

export default function Home() {
  const root = useRef(), progress = useRef(0), hover = useRef(-1)
  useLayoutEffect(() => {
    if (calm) return
    const mm = gsap.matchMedia(root)
    // Hero stays on screen while the logo breaks apart and the second line arrives.
    // It is created first so the pins further down measure from the right place.
    mm.add('all', () => {
      gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=280%', pin: true, anticipatePin: 1, scrub: true, refreshPriority: 3,
        onUpdate: (s) => { progress.current = s.progress } } })
        .to('.hero-copy', { yPercent: -18, autoAlpha: 0, duration: .16 }, 0)
        .fromTo('.hero-second', { opacity: 0, scale: .86 }, { opacity: 1, scale: 1, duration: .16 }, .2)
        .to('.hero-second', { opacity: 0, y: -70, duration: .1 }, .47)
        .fromTo('.hero-lines', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: .12 }, .74)
        .to({}, { duration: .14 }, .86)
    })
    mm.add('(min-width: 900px)', () => {
      const track = root.current.querySelector('.track')
      const dist = () => track.scrollWidth - document.documentElement.clientWidth
      const slide = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.lines', pin: true, anticipatePin: 1, scrub: 1, end: () => `+=${dist()}`, invalidateOnRefresh: true, refreshPriority: 2 } })
      gsap.utils.toArray('.slide img').forEach((im) => gsap.fromTo(im, { xPercent: -8 }, { xPercent: 8, ease: 'none',
        scrollTrigger: { trigger: im.parentNode, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } }))
    })
    mm.add('all', () => {
      gsap.fromTo('.statement span', { opacity: .12 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top 80%', end: 'bottom 45%', scrub: true } })
      gsap.utils.toArray('.marquee div').forEach((m, i) => gsap.fromTo(m, { xPercent: i ? -35 : 0 }, { xPercent: i ? 0 : -35, ease: 'none', scrollTrigger: { trigger: '.marquee', scrub: .6 } }))
      gsap.from('.docs li', { x: 24, opacity: 0, stagger: .08, duration: .7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.docs', start: 'top 84%', once: true } })
    })
    return () => mm.revert()
  }, [])
  const names = categories.flatMap((c) => c.products.map((p) => p.name))
  return (
    <div ref={root}>
      <section className="hero">
        <Hero3D progress={progress} hover={hover} />
        <div className="wrap hero-copy">
          <h1>Indian excellence, connecting <span className="nowrap">the globe.</span></h1>
          <p>Packaging goods, spices, agriculture products, biodegradable products and handicrafts, sourced and shipped for importers and wholesalers.</p>
          <div className="actions"><Btn to="/products" kind="btn-gold">Explore products</Btn><Btn to="/contact" kind="btn-line">Talk to our export desk</Btn></div>
        </div>
        <p className="hero-second">Born from Roots. Built for the World.</p>
        <nav className="hero-lines" aria-label="Product lines">
          <h2>Five categories. One destination.</h2>
          {categories.map((c, i) => (
            <Link key={c.id} to={`/products?line=${c.id}`} onPointerEnter={() => { hover.current = i }} onPointerLeave={() => { hover.current = -1 }}
              style={{ '--x': SLOTS.wide[i][0], '--y': SLOTS.wide[i][1], '--mx': SLOTS.narrow[i][0], '--my': SLOTS.narrow[i][1] }}>
              <b>{c.short}</b><small>{c.products.length} products</small>
            </Link>
          ))}
        </nav>
      </section>

      <section className="section"><div className="wrap">
        <p className="statement">{statement.split(' ').map((w, i) => <span key={i}>{w} </span>)}</p>
      </div></section>

      <section className="lines">
        <div className="track">
          <div className="intro"><h2>Five product lines, one export partner</h2><p>One order, one team, handling everything from quotation to delivery.</p></div>
          {categories.map((c) => (
            <Link key={c.id} to={`/products?line=${c.id}`} className="slide">
              <img src={img(c.image)} alt="" decoding="async" />
              <span><h3>{c.name}</h3><p>{c.summary}</p><small>{c.products.map((p) => p.name).join(', ')}</small></span>
            </Link>
          ))}
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        {[names.slice(0, Math.ceil(names.length / 2)), names.slice(Math.ceil(names.length / 2))].map((row, i) => <div key={i}>{[...row, ...row].map((n, k) => <span key={k}>{n}</span>)}</div>)}
      </div>

      <section className="section showcase">
        <div className="wrap"><h2>Buyers ask for these first</h2><p>Open a panel to explore details and send an enquiry.</p></div>
        <Showcase />
      </section>

      <section className="section world"><div className="wrap split">
        <div><h2>Packed in India, bound for your port</h2><p>Example sea routes from Mundra. Tell us your destination and we will quote for it. Drag the globe to turn it.</p><Btn to="/contact" kind="btn-navy">Quote my route</Btn></div>
        <Globe />
      </div></section>

      <Steps />

      <section className="section stone"><div className="wrap split top">
        <div><h2>Paperwork that clears customs</h2><p>The documents usually needed for an export shipment. What applies depends on your product and country.</p><Btn to="/contact" kind="btn-outline">Ask about your market</Btn></div>
        <ul className="docs">{documents.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ul>
      </div></section>

      <section className="section"><div className="wrap split top">
        <h2>Questions buyers ask first</h2>
        <Faq items={faqs} />
      </div></section>
    </div>
  )
}
