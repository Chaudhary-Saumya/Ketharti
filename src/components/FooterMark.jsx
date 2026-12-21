import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import gsap from 'gsap'
import { MARK_TILES, MARK_VIEWBOX } from '../data/mark.js'
import { calm } from '../fx.js'

/**
 * Ketharti footer mark — real WebGL.
 *
 * Your SVG tiles are extruded into bevelled 3D solids (SVGLoader + ExtrudeGeometry).
 * - Rest:   ghost glass tiles + gold wire edges, slow idle sway, faces the cursor
 * - Hover:  a gold "metal fill" sweeps arm by arm, tiles pop forward, light follows cursor
 * - Click:  gyroscopic 360 spin, tiles tumble outward in depth, shockwave ring + gold sparks,
 *           then elastic re-assembly
 *
 * Needs:  npm i three   (>= 0.150)
 */

const GOLD = new THREE.Color('#e8bf62')
const REST = new THREE.Color('#0a1a4d')
const SPARKS = 64

export default function FooterMark() {
  const btnRef = useRef(null)
  const canvasRef = useRef(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const btn = btnRef.current
    const canvas = canvasRef.current
    if (!btn || !canvas) return

    /* ---------- renderer / scene ---------- */
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch {
      setFallback(true)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
    camera.position.set(0, 0, 5.6)

    // Image-based lighting so the gold actually looks like metal
    const pmrem = new THREE.PMREMGenerator(renderer)
    const roomEnv = new RoomEnvironment()
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture
    scene.environment = envTex

    const key = new THREE.DirectionalLight(0xfff1cc, 1.4)
    key.position.set(2, 3, 4)
    const cursorLight = new THREE.PointLight(0xffe3a0, 14, 0, 2)
    cursorLight.position.set(0, 0, 2.6)
    scene.add(key, cursorLight)

    /* ---------- build the mark from the SVG tiles ---------- */
    const [VB_X, VB_Y, VB_W, VB_H] = MARK_VIEWBOX.split(' ').map(Number)
    const CX = VB_X + VB_W / 2
    const CY = VB_Y + VB_H / 2
    const S = 2 / Math.max(VB_W, VB_H) // mark spans ~2 world units

    const tilt = new THREE.Group() // pointer tilt
    const spin = new THREE.Group() // click spin
    const flip = new THREE.Group() // svg (y-down) -> three (y-up)
    flip.scale.set(S, -S, S)
    spin.add(flip)
    tilt.add(spin)
    scene.add(tilt)

    const loader = new SVGLoader()
    const tiles = MARK_TILES.map((t, i) => {
      const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${t.d}"/></svg>`)
      const shapes = data.paths.flatMap((p) => SVGLoader.createShapes(p))
      const geo = new THREE.ExtrudeGeometry(shapes, {
        depth: 22,
        bevelEnabled: true,
        bevelThickness: 3,
        bevelSize: 2.2,
        bevelSegments: 3,
        curveSegments: 10,
      })
      geo.computeBoundingBox()
      const c = geo.boundingBox.getCenter(new THREE.Vector3())
      geo.translate(-c.x, -c.y, -c.z) // pivot each tile around its own centre

      const mat = new THREE.MeshPhysicalMaterial({
        color: REST.clone(),
        metalness: 0.2,
        roughness: 0.55,
        clearcoat: 1,
        clearcoatRoughness: 0.18,
        transparent: true,
        opacity: 0.18,
        emissive: GOLD.clone(),
        emissiveIntensity: 0,
      })
      const mesh = new THREE.Mesh(geo, mat)
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 30),
        new THREE.LineBasicMaterial({ color: GOLD.clone(), transparent: true, opacity: 0.55 }),
      )
      mesh.add(edge)

      const grp = new THREE.Group()
      const px = c.x - CX
      const py = c.y - CY
      grp.position.set(px, py, 0)
      grp.add(mesh)
      flip.add(grp)

      const dist = Math.hypot(px, py) || 1
      return {
        grp, mesh, mat, edge,
        px, py, dist,
        ux: px / dist, uy: py / dist,
        arm: t.arm ?? 0,
        s1: Math.sin(i * 47.3),
        s2: Math.cos(i * 12.9),
        h: 0, // hover amount 0..1
        f: 0, // click flash 0..1
      }
    })

    // shockwave ring (stays in screen space, does not spin)
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 0.935, 128),
      new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    )
    ring.position.z = -0.15
    scene.add(ring)

    // sparks
    const sparkPos = new Float32Array(SPARKS * 3)
    const sparkGeo = new THREE.BufferGeometry()
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3))
    const sparkVel = Array.from({ length: SPARKS }, () => {
      const a = Math.random() * Math.PI * 2
      const r = 0.7 + Math.random() * 1.1
      return [Math.cos(a) * r, Math.sin(a) * r, (Math.random() - 0.5) * 1.4]
    })
    const sparks = new THREE.Points(
      sparkGeo,
      new THREE.PointsMaterial({
        color: GOLD, size: 0.05, sizeAttenuation: true, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    )
    sparks.frustumCulled = false
    scene.add(sparks)
    const sparkState = { p: 0 }

    /* ---------- sizing ---------- */
    const resize = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(() => { resize(); if (calm) draw(0) })
    ro.observe(canvas)

    /* ---------- per-frame ---------- */
    const pointer = { x: 0, y: 0 }
    let hovering = false
    let visible = true
    let busy = false
    let tl = null

    const applyTile = (s) => {
      const m = Math.max(s.h, s.f)
      s.mat.color.lerpColors(REST, GOLD, m)
      s.mat.opacity = 0.18 + 0.82 * m
      s.mat.metalness = 0.2 + 0.8 * m
      s.mat.roughness = 0.55 - 0.27 * m
      s.mat.emissiveIntensity = s.f * 0.8
      s.mat.depthWrite = m > 0.7
      s.edge.material.opacity = 0.55 * (1 - m) + 0.15
      s.mesh.position.z = s.h * 16 // hover pop, in svg units
    }

    const draw = (time) => {
      const tx = hovering ? pointer.y * 0.45 : Math.cos(time * 0.5) * 0.08
      const ty = hovering ? pointer.x * 0.45 : Math.sin(time * 0.7) * 0.2
      tilt.rotation.x += (tx - tilt.rotation.x) * 0.08
      tilt.rotation.y += (ty - tilt.rotation.y) * 0.08
      const ts = hovering ? 1.05 : 1
      tilt.scale.setScalar(tilt.scale.x + (ts - tilt.scale.x) * 0.1)

      cursorLight.position.x += (pointer.x * 2.2 - cursorLight.position.x) * 0.15
      cursorLight.position.y += (-pointer.y * 2.2 - cursorLight.position.y) * 0.15

      for (const s of tiles) applyTile(s)

      // sparks
      const p = sparkState.p
      const base = 0.35
      for (let i = 0; i < SPARKS; i++) {
        const v = sparkVel[i]
        const len = Math.hypot(v[0], v[1]) || 1
        sparkPos[i * 3] = (v[0] / len) * base + v[0] * p
        sparkPos[i * 3 + 1] = (v[1] / len) * base + v[1] * p
        sparkPos[i * 3 + 2] = v[2] * p
      }
      sparkGeo.attributes.position.needsUpdate = true
      sparks.material.opacity = p > 0 && p < 1 ? (1 - p) : 0

      renderer.render(scene, camera)
    }

    const tick = (time) => { if (visible) draw(time) }

    /* ---------- interaction ---------- */
    const enter = () => {
      hovering = true
      tiles.forEach((s) => {
        gsap.to(s, { h: 1, duration: 0.55, delay: s.arm * 0.07, ease: 'power2.out', overwrite: 'auto' })
      })
    }
    const leave = () => {
      hovering = false
      pointer.x = 0
      pointer.y = 0
      tiles.forEach((s) => {
        gsap.to(s, { h: 0, duration: 0.7, delay: s.arm * 0.04, ease: 'power2.inOut', overwrite: 'auto' })
      })
    }
    const move = (e) => {
      const r = btn.getBoundingClientRect()
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1
      pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1
    }

    const burst = () => {
      if (busy) return
      busy = true
      tl?.kill()
      tl = gsap.timeline({
        onComplete: () => {
          busy = false
          spin.rotation.y = 0
          spin.rotation.z = 0
          sparkState.p = 0
          ring.material.opacity = 0
        },
      })

      // gyroscopic roll of the whole mark
      tl.fromTo(spin.rotation, { y: 0, z: 0 }, { y: Math.PI * 2, z: Math.PI * 0.4, duration: 1.5, ease: 'expo.inOut' }, 0)
      tl.to(spin.rotation, { z: 0, duration: 0.5, ease: 'power2.out' }, 1.1)

      // tiles: depth-layered explode, then elastic re-assembly
      tiles.forEach((s) => {
        const d = s.arm * 0.05
        const lift = 55 + s.dist * 0.9
        const zOut = 90 + s.dist * 0.7

        tl.to(s.grp.position, { x: s.px + s.ux * lift, y: s.py + s.uy * lift, z: zOut, duration: 0.5, ease: 'power3.out' }, d)
        tl.to(s.grp.rotation, { x: s.s1 * 1.8, y: s.s2 * 1.8, z: s.ux * 0.9, duration: 0.5, ease: 'power3.out' }, d)
        tl.to(s.grp.scale, { x: 1.15, y: 1.15, z: 1.15, duration: 0.5, ease: 'power3.out' }, d)
        tl.to(s, { f: 1, duration: 0.2, ease: 'power2.out' }, d)

        tl.to(s.grp.position, { x: s.px, y: s.py, z: 0, duration: 1.0, ease: 'elastic.out(1, 0.6)' }, d + 0.55)
        tl.to(s.grp.rotation, { x: 0, y: 0, z: 0, duration: 0.9, ease: 'elastic.out(1, 0.7)' }, d + 0.55)
        tl.to(s.grp.scale, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'power3.inOut' }, d + 0.55)
        tl.to(s, { f: 0, duration: 0.9, ease: 'power2.inOut' }, d + 0.7)
      })

      // shockwave + sparks
      tl.fromTo(ring.scale, { x: 0.5, y: 0.5 }, { x: 2.6, y: 2.6, duration: 1.0, ease: 'power2.out' }, 0.05)
      tl.fromTo(ring.material, { opacity: 0.9 }, { opacity: 0, duration: 1.0, ease: 'power1.out' }, 0.05)
      tl.fromTo(sparkState, { p: 0.001 }, { p: 1, duration: 1.1, ease: 'power2.out' }, 0.1)
    }

    btn.addEventListener('pointerenter', enter)
    btn.addEventListener('pointerleave', leave)
    btn.addEventListener('pointermove', move)
    btn.addEventListener('focus', enter)
    btn.addEventListener('blur', leave)
    btn.addEventListener('click', burst)

    /* ---------- start ---------- */
    resize()
    let io
    if (calm) {
      // reduced motion: one static, fully lit frame
      tiles.forEach((s) => { s.h = 1 })
      draw(0)
    } else {
      io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { threshold: 0 })
      io.observe(btn)
      gsap.ticker.add(tick)
    }

    return () => {
      btn.removeEventListener('pointerenter', enter)
      btn.removeEventListener('pointerleave', leave)
      btn.removeEventListener('pointermove', move)
      btn.removeEventListener('focus', enter)
      btn.removeEventListener('blur', leave)
      btn.removeEventListener('click', burst)
      gsap.ticker.remove(tick)
      tl?.kill()
      gsap.killTweensOf(tiles)
      io?.disconnect()
      ro.disconnect()
      scene.traverse((o) => {
        o.geometry?.dispose?.()
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose())
      })
      envTex.dispose()
      roomEnv.dispose?.()
      pmrem.dispose()
      renderer.dispose()
    }
  }, [])

  return (
    <button
      ref={btnRef}
      type="button"
      className="footer-mark-btn"
      aria-label="Ketharti interactive mark — click to animate"
    >
      {fallback ? (
        <svg className="footer-mark-fallback" viewBox={MARK_VIEWBOX} aria-hidden="true">
          {MARK_TILES.map((t, i) => <path key={i} d={t.d} />)}
        </svg>
      ) : (
        <canvas ref={canvasRef} className="footer-mark-canvas" aria-hidden="true" />
      )}
    </button>
  )
}
