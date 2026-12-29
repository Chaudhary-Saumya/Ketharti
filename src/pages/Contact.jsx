import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHead from '../components/PageHead.jsx'
import Faq from '../components/Faq.jsx'
import SocialLinks from '../components/SocialLinks.jsx'
import { categories, company, faqs } from '../data/site.js'

const allProducts = [...new Set(categories.flatMap((c) => c.products.map((p) => p.name)))]
const categoryForProduct = (name) => categories.find((c) => c.products.some((p) => p.name === name))?.id ?? null

function buildLinks(f) {
  const subject = `Quote request: ${f.product}`
  const body = [
    `Name: ${f.name}`, `Company: ${f.company || '-'}`, `Email: ${f.email}`, `Product: ${f.product}`,
    `Quantity: ${f.quantity || '-'}`, `Destination: ${f.destination || '-'}`, '', f.message,
  ].join('\n')
  return {
    mail: `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    chat: `https://wa.me/${company.whatsapp}?text=${encodeURIComponent(`${subject}\n${body}`)}`,
  }
}

export default function Contact() {
  const [params] = useSearchParams()
  const preset = params.get('product') || ''
  const [status, setStatus] = useState('idle') // idle | sending | saved | error | draft
  const [errorMsg, setErrorMsg] = useState('')
  const [links, setLinks] = useState(null)
  const [line, setLine] = useState(() => (preset ? categoryForProduct(preset) : null))
  const [product, setProduct] = useState(preset)
  const formRef = useRef()

  const activeCategory = categories.find((c) => c.id === line)
  const productOptions = activeCategory
    ? activeCategory.products.map((p) => p.name)
    : allProducts

  const resetNotice = () => {
    if (status === 'draft' || status === 'error') {
      setStatus('idle')
      setErrorMsg('')
    }
  }

  const choose = (c) => {
    resetNotice()
    if (line === c.id) {
      setLine(null)
      setProduct('')
      return
    }
    setLine(c.id)
    setProduct(c.products[0].name)
  }

  const sendAnother = () => {
    setStatus('idle')
    setLinks(null)
    setErrorMsg('')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (status === 'sending') return

    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form))
    const fallbackLinks = buildLinks(f)

    // Silently ignore automated spam bots filling the non-autofillable honeypot trap.
    if (f._hp_check) {
      form.reset()
      setLine(null)
      setProduct('')
      setLinks(fallbackLinks)
      setStatus('saved')
      return
    }

    // If the Google Sheet endpoint isn't configured yet, offer email / WhatsApp directly.
    if (!company.contactEndpoint) {
      setLinks(fallbackLinks)
      setStatus('draft')
      return
    }

    setStatus('sending')
    setErrorMsg('')

    try {
      // text/plain avoids a CORS OPTIONS preflight rejected by Google Apps Script web apps.
      const res = await fetch(company.contactEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        redirect: 'follow',
        body: JSON.stringify({
          name: f.name,
          company: f.company || '',
          email: f.email,
          product: f.product,
          quantity: f.quantity || '',
          destination: f.destination || '',
          message: f.message,
          website: '',
        }),
      })

      let data = null
      try { data = JSON.parse(await res.text()) } catch { /* handled below */ }
      if (!res.ok || data?.ok !== true) {
        throw new Error(data?.error || 'Could not save your enquiry right now.')
      }

      form.reset()
      setLine(null)
      setProduct('')
      setLinks(fallbackLinks)
      setStatus('saved')
    } catch (err) {
      setLinks(fallbackLinks)
      setErrorMsg(err?.message || 'Could not send right now. Please use Email or WhatsApp below.')
      setStatus('error')
    }
  }

  return (
    <>
      <PageHead image="cardamom" title="Contact us" text="Share the product, quantity and destination, and we can quote accurately." />
      <div className="wrap reach">
        {[['Email us', company.email, `mailto:${company.email}`], ['Call us', company.phone, `tel:${company.phone.replace(/\s/g, '')}`], ['WhatsApp', 'Start a chat', `https://wa.me/${company.whatsapp}`]].map(([t, v, h]) => (
          <a key={t} className="tilt" href={h} target="_blank" rel="noreferrer"><h3>{t}</h3><span>{v}</span></a>
        ))}
      </div>
      <section className="section">
        <div className="wrap contact">
          <form ref={formRef} onSubmit={submit} onChange={resetNotice}>
            {/* Honeypot anti-spam trap (named to avoid browser/extension autofill) */}
            <input
              className="hp-field"
              type="text"
              name="_hp_check"
              tabIndex={-1}
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              aria-hidden="true"
            />
            <div className="full chips" role="group" aria-label="Product line">
              <p>What are you looking for?</p>
              {categories.map((c) => <button type="button" key={c.id} aria-pressed={line === c.id} onClick={() => choose(c)}>{c.short}</button>)}
            </div>
            <label>Your name<input name="name" required maxLength={120} autoComplete="name" /></label>
            <label>Company<input name="company" maxLength={160} autoComplete="organization" /></label>
            <label>Email<input name="email" type="email" required maxLength={180} autoComplete="email" /></label>
            <label>Product
              <select name="product" value={product} onChange={(e) => setProduct(e.target.value)} required>
                <option value="" disabled>
                  {activeCategory ? `Choose from ${activeCategory.short}` : 'Choose a product'}
                </option>
                {productOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                <option value="Several products">Several products</option>
              </select>
            </label>
            <label>Quantity<input name="quantity" maxLength={100} placeholder="e.g. 5 tonnes" /></label>
            <label>Destination port or country<input name="destination" maxLength={120} /></label>
            <label className="full">Details<textarea name="message" rows="4" maxLength={2000} placeholder="Grade, size, packing, delivery date" required /></label>
            <div className="full" aria-live="polite">
              {status === 'saved' && (
                <div className="ready ok" role="status">
                  <p><strong>Thank you!</strong> Your enquiry has been saved. Our export desk will reply shortly.</p>
                  {links && <a className="btn btn-outline" href={links.chat} target="_blank" rel="noreferrer">Also chat on WhatsApp</a>}
                  <button type="button" className="btn btn-navy" onClick={sendAnother}>Send another enquiry</button>
                </div>
              )}
              {status === 'error' && (
                <div className="ready err" role="alert">
                  <p>{errorMsg}</p>
                  <button type="submit" className="btn btn-navy">Try again</button>
                  {links && <a className="btn btn-outline" href={links.mail}>Send by email</a>}
                  {links && <a className="btn btn-outline" href={links.chat} target="_blank" rel="noreferrer">Send on WhatsApp</a>}
                </div>
              )}
              {status === 'draft' && links && (
                <div className="ready" role="status">
                  <p>Your message is ready. Choose how to send it.</p>
                  <a className="btn btn-navy" href={links.mail}>Send by email</a>
                  <a className="btn btn-outline" href={links.chat} target="_blank" rel="noreferrer">Send on WhatsApp</a>
                </div>
              )}
              {(status === 'idle' || status === 'sending') && (
                <button type="submit" className="btn btn-navy" disabled={status === 'sending'}>
                  {status === 'sending' ? 'Sending enquiry…' : company.contactEndpoint ? 'Submit enquiry' : 'Prepare enquiry'}
                </button>
              )}
            </div>
          </form>
          <aside>
            <h2>Export desk</h2>
            <dl>
              <dt>Email</dt><dd><a href={`mailto:${company.email}`}>{company.email}</a></dd>
              <dt>Phone and WhatsApp</dt><dd>{company.phone}</dd>
              <dt>Office</dt><dd>{company.address.map((l) => <span key={l}>{l}</span>)}</dd>
              <dt>Hours</dt><dd>{company.hours}</dd>
            </dl>
            <SocialLinks variant="icons" heading="Follow us" />
          </aside>
        </div>
      </section>
      <section className="section stone"><div className="wrap split top">
        <h2>Before you write</h2>
        <Faq items={faqs} />
      </div></section>
    </>
  )
}
