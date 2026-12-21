import { useState } from 'react'

/** Smoothly animated FAQ accordion with single-item expand. */
export default function Faq({ items }) {
  const [open, setOpen] = useState(null)

  return (
    <div className="faq-list">
      {items.map(([q, a], i) => {
        const isOpen = open === i
        return (
          <div key={q} className={`faq-item${isOpen ? ' open' : ''}`}>
            <button
              type="button"
              className="faq-q"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
            >
              <span>{q}</span>
              <i aria-hidden="true" />
            </button>
            <div className="faq-a" aria-hidden={!isOpen}>
              <div><p>{a}</p></div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
