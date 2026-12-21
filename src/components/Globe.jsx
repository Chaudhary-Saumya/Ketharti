import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { geoEquirectangular, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import topo from 'world-atlas/land-110m.json'

const at = (lat, lon, r = 100) => new THREE.Vector3().setFromSphericalCoords(r, THREE.MathUtils.degToRad(90 - lat), THREE.MathUtils.degToRad(lon))
const HOME = [22.8, 69.7] // Mundra port
const PORTS = [[25, 55], [51.9, 4.5], [40.7, -74], [-4, 39.7], [1.3, 103.8], [-33.9, 151.2]]

let cachedDots = null
function landDots() {
  if (cachedDots) return cachedDots
  const c = Object.assign(document.createElement('canvas'), { width: 360, height: 180 }), x = c.getContext('2d')
  x.beginPath(); geoPath(geoEquirectangular().scale(180 / Math.PI).translate([180, 90]), x)(feature(topo, topo.objects.land)); x.fill()
  const px = x.getImageData(0, 0, 360, 180).data, out = []
  for (let lat = -58; lat < 82; lat += 1.9)
    for (let lon = -180; lon < 180; lon += 1.9 / Math.cos(lat * Math.PI / 180))
      if (px[(Math.floor(90 - lat) * 360 + Math.floor(lon + 180)) * 4 + 3] > 120) out.push(at(lat, lon))
  cachedDots = out
  return out
}

export default function Globe() {
  const box = useRef()
  useEffect(() => {
    const el = box.current
    if (!el) return
    let mounted = true, cleanup = () => {}

    // Defer WebGL context and land dot generation until near the viewport so initial page load stays fast.
    const boot = () => {
      if (!mounted) return
      let gl
      try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch { return }
      const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 1, 1000)
      cam.position.z = 395
      gl.setPixelRatio(Math.min(devicePixelRatio, 1.5))
      el.appendChild(gl.domElement)

      const world = new THREE.Group(); scene.add(world)
      const gold = new THREE.MeshBasicMaterial({ color: 0xecca74 })
      const sphereGeo = new THREE.SphereGeometry(99, 48, 48)
      const sphereMat = new THREE.MeshBasicMaterial({ color: 0x031447 })
      world.add(new THREE.Mesh(sphereGeo, sphereMat))

      const dotsGeo = new THREE.BufferGeometry().setFromPoints(landDots())
      const dotsMat = new THREE.PointsMaterial({ color: 0x8fa4d8, size: 1.7 })
      world.add(new THREE.Points(dotsGeo, dotsMat))

      const pinGeos = []
      const pin = (v, s) => {
        const g = new THREE.SphereGeometry(s, 10, 10)
        pinGeos.push(g)
        const m = new THREE.Mesh(g, gold); m.position.copy(v); world.add(m); return m
      }
      pin(at(...HOME), 3)
      const routes = PORTS.map((p) => {
        const a = at(...HOME), b = at(...p), lift = Math.min(a.angleTo(b) * .12, .17)
        const curve = new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => a.clone().lerp(b, i / 40).setLength(100 * (1 + lift * Math.sin(Math.PI * i / 40)))))
        const tube = new THREE.TubeGeometry(curve, 64, .45, 6)
        world.add(new THREE.Mesh(tube, gold)); pin(b, 1.6)
        return { curve, tube, dot: pin(a, 2) }
      })

      let spin = 0, targetSpin = 0, drag = null, elapsed = 0, last = 0, visible = false
      const down = (e) => { drag = e.clientX }, up = () => { drag = null }
      const move = (e) => { if (drag !== null) { targetSpin += (e.clientX - drag) * .006; drag = e.clientX } }
      el.addEventListener('pointerdown', down)
      addEventListener('pointerup', up)
      addEventListener('pointercancel', up)
      addEventListener('pointermove', move, { passive: true })

      const ro = new ResizeObserver(() => { const w = el.clientWidth; if (w > 0) gl.setSize(w, w) })
      ro.observe(el)
      if (el.clientWidth > 0) gl.setSize(el.clientWidth, el.clientWidth)

      const draw = (now) => {
        if (!visible) return
        if (!last) last = now
        const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
        last = now
        elapsed += dt
        spin += (targetSpin - spin) * (1 - Math.exp(-8 * dt))
        world.rotation.set(.3, -1.2 + spin + Math.sin(elapsed * .18) * .65, 0)
        routes.forEach((r, i) => {
          r.tube.setDrawRange(0, Math.floor(64 * Math.min(Math.max((elapsed - i * .25) / 1.3, 0), 1)) * 36)
          r.curve.getPoint((elapsed * .22 + i / 6) % 1, r.dot.position)
          r.dot.visible = elapsed > 1.5 + i * .25
        })
        gl.render(scene, cam)
      }
      const visIo = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        if (visible) last = 0
        gl.setAnimationLoop(visible ? draw : null)
      }, { threshold: .05 })
      visIo.observe(el)

      cleanup = () => {
        gl.setAnimationLoop(null); visIo.disconnect(); ro.disconnect()
        removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('pointermove', move)
        el.removeEventListener('pointerdown', down)
        sphereGeo.dispose(); sphereMat.dispose(); dotsGeo.dispose(); dotsMat.dispose(); gold.dispose()
        pinGeos.forEach((g) => g.dispose()); routes.forEach((r) => r.tube.dispose())
        gl.dispose(); gl.forceContextLoss(); gl.domElement.remove()
      }
    }

    const lazyIo = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { lazyIo.disconnect(); boot() }
    }, { rootMargin: '450px 0px' })
    lazyIo.observe(el)

    return () => { mounted = false; lazyIo.disconnect(); cleanup() }
  }, [])
  return <div className="globe" ref={box} role="img" aria-label="Globe showing example sea routes from India" />
}
