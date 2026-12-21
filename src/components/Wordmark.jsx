import { useRef, useState } from 'react'

// Giant footer name: the letter under the pointer or finger lights up without layout hit-test thrashing.
export default function Wordmark() {
  const [at, setAt] = useState(-9)
  const last = useRef(-9)
  const setIndex = (i) => {
    if (i !== last.current) {
      last.current = i
      setAt(i)
    }
  }
  const onMove = (e) => {
    if (e.pointerType === 'touch') {
      const el = document.elementFromPoint(e.clientX, e.clientY)
      setIndex(Number(el?.dataset?.i ?? -9))
      return
    }
    const idx = e.target?.dataset?.i
    setIndex(idx !== undefined ? Number(idx) : -9)
  }
  return (
    <div className="footer-word" aria-hidden="true" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setIndex(-9)}>
      {[...'Ketharti'].map((l, i) => <span key={i} data-i={i} className={i === at ? 'lit' : Math.abs(i - at) === 1 ? 'near' : ''}>{l}</span>)}
    </div>
  )
}
