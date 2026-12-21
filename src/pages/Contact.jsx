import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHead from '../components/PageHead.jsx'
import Faq from '../components/Faq.jsx'
import SocialLinks from '../components/SocialLinks.jsx'
import { categories, company, faqs } from '../data/site.js'

const allProducts = categories.flatMap((c) => c.products.map((p) => p.name))

export default function Contact() {
  const [params] = useSearchParams()
  const preset = params.get('product')
  const [draft, setDraft] = useState(null)
  const [line, setLine] = useState(null)
  const select = useRef()
  const choose = (c) => { setDraft(null); setLine(c.id); select.current.value = c.products[0].name }

  // No backend yet: the form builds an email or WhatsApp message.
  // To send from a server instead, replace this with a fetch() to your API.
  const submit = (e) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    const subject = `Quote request: ${f.product}`
    const body = [
      `Name: ${f.name}`, `Company: ${f.company || '-'}`, `Email: ${f.email}`, `Product: ${f.product}`,
      `Quantity: ${f.quantity || '-'}`, `Destination: ${f.destination || '-'}`, '', f.message,
    ].join('\n')
    setDraft({
      mail: `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      chat: `https://wa.me/${company.whatsapp}?text=${encodeURIComponent(`${subject}\n${body}`)}`,
    })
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
          <form onSubmit={submit} onChange={() => setDraft(null)}>
            <div className="full chips" role="group" aria-label="Product line">
              <p>What are you looking for?</p>
              {categories.map((c) => <button type="button" key={c.id} aria-pressed={line === c.id} onClick={() => choose(c)}>{c.short}</button>)}
            </div>
            <label>Your name<input name="name" required autoComplete="name" /></label>
            <label>Company<input name="company" autoComplete="organization" /></label>
            <label>Email<input name="email" type="email" required autoComplete="email" /></label>
            <label>Product
              <select ref={select} name="product" key={preset} defaultValue={preset || ''} required>
                <option value="" disabled>Choose a product</option>
                {allProducts.filter((p, i) => allProducts.indexOf(p) === i).map((p) => <option key={p}>{p}</option>)}
                <option>Several products</option>
              </select>
            </label>
            <label>Quantity<input name="quantity" placeholder="e.g. 5 tonnes" /></label>
            <label>Destination port or country<input name="destination" /></label>
            <label className="full">Details<textarea name="message" rows="4" placeholder="Grade, size, packing, delivery date" required /></label>
            <div className="full">
              {draft ? (
                <div className="ready" role="status">
                  <p>Your message is ready. Choose how to send it.</p>
                  <a className="btn btn-navy" href={draft.mail}>Send by email</a>
                  <a className="btn btn-outline" href={draft.chat} target="_blank" rel="noreferrer">Send on WhatsApp</a>
                </div>
              ) : <button className="btn btn-navy">Prepare enquiry</button>}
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
