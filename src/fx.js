import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
export let lenis = null

export function startSmooth() {
  // rAF-throttled gold light that follows the pointer on dark sections (zero layout thrashing).
  let glowRaf = 0, lastGlow = null
  const glow = (e) => {
    if (e.pointerType !== 'mouse') return
    const s = e.target.closest?.('.pagehead, .footer, .cs, .showcase, .navy')
    if (!s) return
    lastGlow = { s, x: e.clientX, y: e.clientY }
    if (glowRaf) return
    glowRaf = requestAnimationFrame(() => {
      glowRaf = 0
      if (!lastGlow) return
      const r = lastGlow.s.getBoundingClientRect()
      lastGlow.s.style.setProperty('--gx', `${lastGlow.x - r.x}px`)
      lastGlow.s.style.setProperty('--gy', `${lastGlow.y - r.y}px`)
    })
  }
  addEventListener('pointermove', glow, { passive: true })

  if (calm) {
    return () => {
      if (glowRaf) cancelAnimationFrame(glowRaf)
      removeEventListener('pointermove', glow)
    }
  }

  lenis = new Lenis({ lerp: 0.068, wheelMultiplier: 0.95, smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (t) => lenis.raf(t * 1000)
  gsap.ticker.add(tick)
  // Smooth recovery after any micro-stall so animations never teleport or glitch.
  gsap.ticker.lagSmoothing(500, 33)

  // rAF-throttled card tilt
  let tiltRaf = 0, lastTilt = null
  const tilt = (e) => {
    if (e.pointerType !== 'mouse') return
    const c = e.target.closest?.('.tilt')
    if (!c) return
    lastTilt = { c, x: e.clientX, y: e.clientY }
    if (tiltRaf) return
    tiltRaf = requestAnimationFrame(() => {
      tiltRaf = 0
      if (!lastTilt) return
      const { c: card, x: cx, y: cy } = lastTilt
      const r = card.getBoundingClientRect()
      const x = (cx - r.x) / r.width, y = (cy - r.y) / r.height
      card.style.setProperty('--x', x * 100 + '%')
      card.style.setProperty('--y', y * 100 + '%')
      card.style.transform = `perspective(900px) rotateX(${(.5 - y) * 7}deg) rotateY(${(x - .5) * 7}deg)`
    })
  }
  const flat = (e) => {
    const c = e.target.closest?.('.tilt')
    if (c && !c.contains(e.relatedTarget)) c.style.transform = ''
  }
  addEventListener('pointermove', tilt, { passive: true })
  addEventListener('pointerout', flat, { passive: true })

  return () => {
    if (glowRaf) cancelAnimationFrame(glowRaf)
    if (tiltRaf) cancelAnimationFrame(tiltRaf)
    removeEventListener('pointermove', glow)
    removeEventListener('pointermove', tilt)
    removeEventListener('pointerout', flat)
    gsap.ticker.remove(tick)
    lenis.destroy()
    lenis = null
  }
}

// Scroll effects shared by every page
export function pageMotion() {
  if (calm) return () => {}
  const ctx = gsap.context(() => {
    gsap.from('main h1', { y: 24, opacity: 0, duration: .85, ease: 'power3.out', clearProps: 'transform,opacity' })
    gsap.utils.toArray('main h2:not(.hero-lines h2, .cs h2, dialog h2)').forEach((el) => gsap.from(el, {
      y: 24, opacity: 0, duration: .8, ease: 'power3.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    }))
    gsap.utils.toArray('.card figure, .split figure').forEach((el) => {
      gsap.from(el, { y: 22, opacity: 0, duration: .8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 92%', once: true } })
      const im = el.querySelector('img')
      if (im) gsap.fromTo(im, { scale: 1.14, yPercent: -4 }, { scale: 1.08, yPercent: 4, ease: 'none', scrollTrigger: { trigger: el, scrub: true } })
    })
    gsap.utils.toArray('[data-count]').forEach((el) => gsap.from(el, { textContent: 0, duration: 1.3, snap: { textContent: 1 }, scrollTrigger: { trigger: el, start: 'top 92%', once: true } }))
    if (document.querySelector('.pagehead')) gsap.to('.pagehead > img', { yPercent: 14, scale: 1.1, ease: 'none', scrollTrigger: { trigger: '.pagehead', start: 'top top', end: 'bottom top', scrub: true } })
    if (document.querySelector('.footer-word')) gsap.from('.footer-word span', { yPercent: 35, opacity: 0, stagger: .045, duration: .75, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.footer-word', start: 'top 95%', once: true } })
    if (document.querySelector('.footer-emblem')) gsap.from('.footer-emblem', { y: 24, opacity: 0, duration: .8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.footer-emblem', start: 'top 95%', once: true } })
    gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .2 } })
    if (document.querySelector('.watermark')) gsap.to('.watermark', { rotate: 120, ease: 'none', scrollTrigger: { trigger: '.pagehead', start: 'top top', end: 'bottom top', scrub: true } })
  })
  return () => ctx.revert()
}
