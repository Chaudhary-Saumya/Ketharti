import React, { lazy, Suspense, useEffect, useLayoutEffect } from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import '@fontsource/marcellus/latin-400.css'
import '@fontsource-variable/hanken-grotesk/wght.css'
import '@fontsource/poppins/700.css'
import './styles.css'
import 'lenis/dist/lenis.css'
import './fx.css'
import { startSmooth, pageMotion, lenis } from './fx.js'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
const Products = lazy(() => import('./pages/Products.jsx'))
const Gallery = lazy(() => import('./pages/Gallery.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const Certificates = lazy(() => import('./pages/Certificates.jsx'))
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const titles = { '/': '', '/products': 'Products', '/gallery': 'Gallery', '/about': 'About', '/certificates': 'Certificates', '/contact': 'Contact' }

// Sits before <main>, so each new page measures its scroll effects from the top.
function ScrollReset({ pathname, search }) {
  useLayoutEffect(() => {
    lenis?.stop()
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
    lenis?.scrollTo(0, { immediate: true, force: true })
    lenis?.start()
    const id = requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      lenis?.scrollTo(0, { immediate: true, force: true })
    })
    return () => cancelAnimationFrame(id)
  }, [pathname, search])
  return null
}

function App() {
  const { pathname, search } = useLocation()
  useLayoutEffect(() => startSmooth(), [])
  useLayoutEffect(() => pageMotion(), [pathname])
  useEffect(() => {
    document.title = titles[pathname] ? `${titles[pathname]} | Ketharti Ventures Pvt. Ltd.` : 'Ketharti Ventures Pvt. Ltd.'
  }, [pathname])
  useEffect(() => {
    const fix = () => { ScrollTrigger.sort(); ScrollTrigger.refresh() }
    const t = setTimeout(fix, 220)
    document.fonts.ready.then(fix)
    return () => clearTimeout(t)
  }, [pathname])
  return (
    <>
      <div className="progress" />
      <Header />
      <ScrollReset pathname={pathname} search={search} />
      <main>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/about" element={<About />} />
            <Route path="/certificates" element={<Certificates />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <Analytics route={pathname} path={pathname} />
    </>
  )
}

// HashRouter works on any static host with no server rewrite rules.
ReactDOM.createRoot(document.getElementById('root')).render(<HashRouter><App /></HashRouter>)
