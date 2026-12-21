import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import PageHead from '../components/PageHead.jsx'
import Mark from '../components/Mark.jsx'
import { certificates, documents } from '../data/site.js'
import { calm, lenis } from '../fx.js'

const url = (file) => `${import.meta.env.BASE_URL}${file}`

export default function Certificates() {
  const root = useRef(), dialog = useRef()
  const [open, setOpen] = useState(null)

  useLayoutEffect(() => {
    if (calm) return
    const ctx = gsap.context(() => {
      gsap.from('.docrow', { x: -40, opacity: 0, stagger: 0.08, scrollTrigger: { trigger: '.docrows', start: 'top 82%' } })
    }, root)
    return () => ctx.revert()
  }, [])

  const view = (c) => { setOpen(c); lenis?.stop(); dialog.current.showModal() }

  return (
    <div ref={root}>
      <PageHead image="brass" title="Certificates" text="Registrations behind our exports, and the documents that travel with a shipment." />
      <section className="section stone">
        <div className="wrap">
          <div className="head">
            <h2>Registrations and licences</h2>
            <p>Need a copy for your supplier file? Ask us and we will send it with your quotation.</p>
          </div>
          <ul className="certs">
            {certificates.map((c) => (
              <li key={c.id} className="cert">
                <div className="sheet-card tilt">
                  {c.file ? (
                    <button onClick={() => view(c)} aria-label={`View ${c.name}`}><img src={url(c.file)} alt={c.name} loading="lazy" /></button>
                  ) : (
                    <div className="blank">
                      <Mark />
                      <b>{c.short}</b>
                      <i /><i /><i />
                      <small>Copy not yet uploaded</small>
                    </div>
                  )}
                </div>
                <h3>{c.name}</h3>
                <p className="issuer">{c.issuer}</p>
                <p>{c.about}</p>
                {c.number && <p className="number">No. {c.number}</p>}
                <Link className="text-link" to="/contact">Request a copy</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="section navy">
        <div className="wrap split top">
          <div>
            <h2>With every shipment</h2>
            <p>The documents usually needed for export. What applies depends on your product and country.</p>
          </div>
          <ul className="docrows">
            {documents.map(([t, d]) => <li key={t} className="docrow"><h3>{t}</h3><p>{d}</p></li>)}
          </ul>
        </div>
      </section>
      <dialog ref={dialog} className="lightbox" data-lenis-prevent onClose={() => { setOpen(null); lenis?.start() }}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        {open && (
          <>
            <img src={url(open.file)} alt={open.name} style={{ objectFit: 'contain' }} />
            <div><p>{open.name}</p><button onClick={() => dialog.current.close()}>Close</button></div>
          </>
        )}
      </dialog>
    </div>
  )
}
