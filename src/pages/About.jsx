import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { calm } from '../fx.js'
import PageHead from '../components/PageHead.jsx'
import Steps from '../components/Steps.jsx'
import Globe from '../components/Globe.jsx'
import { Link } from 'react-router-dom'
import { categories, img } from '../data/site.js'

const pillars = [
  ['01', 'Our Mission', 'To simplify international trade by connecting global buyers with dependable suppliers, delivering quality products, transparent business practices and reliable trade solutions.'],
  ['02', 'Our Vision', 'To build a globally respected trading enterprise that connects industries, markets and opportunities across continents.'],
  ['03', 'Our Philosophy', 'Trust before transactions. Relationships before profits. Growth through consistency.'],
]

const values = [
  ['What you approve is what ships', 'The sample you sign off is the reference for production and inspection.'],
  ['Plain terms in writing', 'Price, packing, payment terms and delivery basis are stated in the quotation.'],
  ['One contact per order', 'The same person follows your order from first message to documents.'],
]

export default function About() {
  const mvpRef = useRef()
  useLayoutEffect(() => {
    if (calm) return
    const ctx = gsap.context(() => {
      gsap.from('.mvp-card', {
        y: 26, opacity: 0, stagger: .12, duration: .75, ease: 'power3.out', clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '.mvp-grid', start: 'top 86%', once: true },
      })
      gsap.timeline({ scrollTrigger: { trigger: '.mvp-sign', start: 'top 90%', once: true } })
        .from('.mvp-rule', { scaleX: 0, duration: .6, ease: 'power2.out' })
        .fromTo('.mvp-signature',
          { clipPath: 'inset(0 100% 0 0)', opacity: .2 },
          { clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: 1.15, ease: 'power2.inOut', clearProps: 'clipPath' },
          '-=0.2')
        .from('.mvp-role', { y: 10, opacity: 0, duration: .55, ease: 'power2.out', clearProps: 'transform,opacity' }, '-=0.35')
    }, mvpRef)
    return () => ctx.revert()
  }, [])

  return (
    <>
      <PageHead image="wheat" title="About Ketharti Ventures Pvt. Ltd." text="An export house based in India, working with makers, processors and growers." />
      <section className="section">
        <div className="wrap split">
          <figure><img src={img('basket')} alt="Coiled basket weave" /></figure>
          <div>
            <h2>We stand between the source and your warehouse.</h2>
            <p>Buying from India often means dealing with many small suppliers, each with their own way of packing, pricing and replying. Ketharti Ventures Pvt. Ltd. brings them together under one order and one standard.</p>
            <p>We work across five categories that travel well together: packaging, spices and vegetables, agriculture products, biodegradable products, and handicrafts.</p>
          </div>
        </div>
      </section>
      <div className="wrap counts">
        {[[categories.length, 'product lines'], [categories.flatMap((c) => c.products).length, 'products listed'], [5, 'order stages']].map(([n, t]) => <p key={t}><b data-count>{n}</b>{t}</p>)}
      </div>
      <section ref={mvpRef} className="section navy mvp">
        <div className="wrap">
          <div className="head"><h2>Our mission, vision and philosophy</h2></div>
          <div className="mvp-grid">
            {pillars.map(([num, title, text]) => (
              <article key={title} className="mvp-card">
                <span className="mvp-num" aria-hidden="true">{num}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <div className="mvp-sign">
            <span className="mvp-rule" aria-hidden="true" />
            <p className="mvp-signature">Ketul Chaudhary</p>
            <p className="mvp-role">Founder – <strong>Ketharti Ventures Pvt. Ltd.</strong></p>
          </div>
        </div>
      </section>
      <section className="section stone">
        <div className="wrap">
          <div className="head"><h2>What you can hold us to</h2></div>
          <div className="stack">
            {values.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}
          </div>
        </div>
      </section>
      <Steps />
      <section className="section world"><div className="wrap split">
        <div><h2>Where your cargo can go</h2><p>Example sea routes from Mundra. Drag the globe to turn it.</p><Link className="btn btn-navy" to="/contact"><span>Quote my route</span></Link></div>
        <Globe />
      </div></section>
      <section className="section"><div className="wrap">
        <h2>Explore what we ship</h2>
        <div className="rows">{categories.map((c) => <Link key={c.id} to={`/products?line=${c.id}`}><b>{c.name}</b><img src={img(c.image)} alt="" /></Link>)}</div>
      </div></section>
    </>
  )
}
