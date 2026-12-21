import { useEffect, useRef, useState } from 'react'

/** Sticky category filter bar that shields the top viewport gap once pinned. */
export default function Filters({ label, children }) {
  const sentinel = useRef(null)
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 100),
      { rootMargin: '-97px 0px 0px 0px', threshold: 0 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <div ref={sentinel} aria-hidden="true" style={{ height: 1, marginBottom: -1 }} />
      <div className={`filters${stuck ? ' stuck' : ''}`}>
        <div className="wrap" role="group" aria-label={label}>
          {children}
        </div>
      </div>
    </>
  )
}
