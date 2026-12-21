import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { MARK_TILES, MARK_CENTER } from '../data/mark.js'
import { calm } from '../fx.js'
import Mark from './Mark.jsx'
import { SLOTS } from '../data/heroSlots.js'

// Frame-rate independent exponential smoothing & clamped delta helpers
const clamp = (v, min = 0, max = 1) => Math.min(Math.max(v, min), max)
const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t) }
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt))

// The logo as 15 bevelled gold pieces. They assemble on load, spiral apart on scroll,
// then regroup into five clusters of three: one cluster per product line.
export default function Hero3D({ progress, hover }) {
  const host = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = host.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch { setFailed(true); return }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 1, 1, 3000)
    camera.position.z = 700
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envRT.texture
    const key = new THREE.DirectionalLight(0xffe2a6, 2.2); key.position.set(-200, 260, 300); scene.add(key)
    const rim = new THREE.DirectionalLight(0x6f8fe0, 1.6); rim.position.set(260, -180, 80); scene.add(rim)

    const baseMat = new THREE.MeshStandardMaterial({ color: 0xe0ad4e, metalness: 1, roughness: 0.27 })
    const mats = Array.from({ length: 5 }, () => baseMat.clone())
    const group = new THREE.Group()
    const [cx, cy] = MARK_CENTER
    const loader = new SVGLoader()
    const pieces = MARK_TILES.map((t, i) => {
      const path = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${t.d}"/></svg>`).paths[0]
      const geo = new THREE.ExtrudeGeometry(path.toShapes(), {
        depth: 16, bevelEnabled: true, bevelThickness: 3.5, bevelSize: 1.6, bevelSegments: 2, curveSegments: 8,
      })
      geo.scale(1, -1, -1)
      geo.translate(-cx, cy, 8)
      geo.computeBoundingBox()
      const c = geo.boundingBox.getCenter(new THREE.Vector3())
      geo.translate(-c.x, -c.y, -c.z)
      const mesh = new THREE.Mesh(geo, mats[t.arm])
      group.add(mesh)
      return { mesh, arm: t.arm, x: c.x, y: c.y, r: Math.hypot(c.x, c.y), a: Math.atan2(c.y, c.x), z: c.z, seed: Math.sin(i * 91.7) * 0.5 }
    })

    // each arm, turned to point upwards, becomes one cluster
    for (let arm = 0; arm < 5; arm++) {
      const own = pieces.filter((p) => p.arm === arm)
      const mx = own.reduce((n, p) => n + p.x, 0) / own.length
      const my = own.reduce((n, p) => n + p.y, 0) / own.length
      const turn = Math.PI / 2 - Math.atan2(my, mx)
      own.forEach((p) => {
        const dx = p.x - mx, dy = p.y - my
        p.turn = turn
        p.cx = dx * Math.cos(turn) - dy * Math.sin(turn)
        p.cy = dx * Math.sin(turn) + dy * Math.cos(turn)
      })
    }
    scene.add(group)

    const count = 420
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) pos.set([(Math.random() - 0.5) * 1100, (Math.random() - 0.5) * 800, (Math.random() - 0.5) * 600], i * 3)
    const dustGeo = new THREE.BufferGeometry()
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const dustMat = new THREE.PointsMaterial({ color: 0xd9b15c, size: 2.2, transparent: true, opacity: 0.55, depthWrite: false })
    const dust = new THREE.Points(dustGeo, dustMat)
    scene.add(dust)

    const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 }
    const move = (e) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1 }
    addEventListener('pointermove', move, { passive: true })

    let wide = true, restY = 0, restScale = 1, viewW = 1, viewH = 1
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h)
      camera.aspect = w / h
      wide = w >= 900
      const half = Math.tan((32 * Math.PI) / 360)
      camera.position.z = wide ? 700 : Math.max(760, (400 / half / camera.aspect) * 0.62)
      camera.updateProjectionMatrix()
      viewH = 2 * camera.position.z * half
      viewW = viewH * camera.aspect
      if (wide) {
        restY = 0
        restScale = Math.min(0.98, camera.aspect * 0.6)
      } else {
        const unit = (2 * camera.position.z * half) / h
        const slot = innerHeight * 0.29
        restY = (h / 2 - (76 + slot / 2)) * unit
        restScale = Math.min((slot * 0.9 * unit) / 330, 0.9)
      }
    }
    const ro = new ResizeObserver(resize); ro.observe(el); resize()

    // Warm up shaders before starting the intro clock so compilation never steals intro frames.
    renderer.render(scene, camera)

    let visible = true
    let raf = 0
    let last = 0
    let elapsed = 0
    let warmed = false
    let s = progress?.current ?? 0
    let activeHover = -2

    const renderFrame = (dt) => {
      // Smooth clock for logo entrance (no skipped frames on startup)
      elapsed += dt
      const intro = calm ? 1 : 1 - Math.pow(1 - clamp((elapsed - 0.08) / 1.55), 3)
      s = damp(s, progress?.current ?? 0, 8.5, dt)
      eased.x = damp(eased.x, pointer.x, 5.5, dt)
      eased.y = damp(eased.y, pointer.y, 5.5, dt)

      const burst = clamp(s / 0.34)
      const g = smooth((s - 0.52) / 0.28)
      const free = 1 - g
      const scatter = (1 - intro) * 1.15 + burst
      const slots = SLOTS[wide ? 'wide' : 'narrow']
      const tileSize = wide ? Math.min((viewW * 0.12) / 105, 1) : (viewW * 0.23) / 105
      const curHover = g > 0.5 ? (hover?.current ?? -1) : -1

      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i]
        const a = p.a + scatter * (0.9 + p.seed)
        const r = p.r * (1 + scatter * (1.2 + p.seed))
        const float = calm ? 0 : Math.sin(elapsed * 1.1 + p.a * 2 + p.r * 0.05) * 6
        const [fx, fy] = slots[p.arm]
        const on = curHover === p.arm
        const k = tileSize * (on ? 1.14 : 1)
        const tx = (fx - 0.5) * viewW + p.cx * k
        const ty = (0.5 - fy) * viewH + p.cy * k + (calm ? 0 : Math.sin(elapsed * 1.3 + p.arm) * 4)
        const scaleFactor = restScale * free + g
        p.mesh.position.set(
          (Math.cos(a) * r * free + tx * g) * scaleFactor,
          (Math.sin(a) * r * free + ty * g) * scaleFactor,
          (p.z + float + scatter * p.seed * 360) * free,
        )
        p.mesh.scale.setScalar(restScale * free + k * g)
        p.mesh.rotation.set(
          scatter * p.seed * 4.2 * free,
          scatter * (p.seed + 0.4) * 2.8 * free + g * Math.sin(elapsed * 0.9 + p.arm) * 0.3,
          scatter * (0.9 + p.seed) * free + p.turn * g,
        )
      }

      if (curHover !== activeHover) {
        activeHover = curHover
        for (let i = 0; i < mats.length; i++) {
          mats[i].emissive.setHex(i === curHover ? 0x4a3204 : 0x000000)
        }
      }

      const away = Math.max(burst, g)
      group.rotation.set(
        eased.y * 0.24 * free,
        (eased.x * 0.36 + (calm ? 0 : Math.sin(elapsed * 0.35) * 0.14)) * free,
        calm ? 0 : Math.sin(-elapsed * 0.05) * free,
      )
      group.position.set(wide ? 170 * (1 - away) : 0, restY * (1 - away), 0)
      dust.rotation.y = elapsed * 0.025 + eased.x * 0.05
      dust.position.y = s * 160
      renderer.render(scene, camera)
    }

    const loop = (now) => {
      raf = 0
      if (!visible) return
      if (!warmed) {
        warmed = true
        last = now
        renderFrame(0)
      } else {
        const dt = clamp((now - last) / 1000, 0, 0.05)
        last = now
        renderFrame(dt)
      }
      raf = requestAnimationFrame(loop)
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(loop)
      }
    })
    io.observe(el)
    raf = requestAnimationFrame(loop)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      ro.disconnect(); io.disconnect(); removeEventListener('pointermove', move)
      pieces.forEach((p) => p.mesh.geometry.dispose())
      dustGeo.dispose(); dustMat.dispose(); baseMat.dispose(); mats.forEach((m) => m.dispose())
      envRT.dispose(); pmrem.dispose()
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    }
  }, [progress, hover])

  return <div ref={host} className="stage3d" aria-hidden="true">{failed && <Mark />}</div>
}
