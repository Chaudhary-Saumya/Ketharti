import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { MARK_TILES, MARK_CENTER } from '../data/mark.js'

const clamp = (v) => Math.min(Math.max(v, 0), 1)
const ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t) }
const span = (p, a, b) => ease((p - a) / (b - a))

const L = 150, H = 62, W = 60 // container length, height, width

export default function ContainerScene({ progress }) {
  const host = useRef()

  useEffect(() => {
    const el = host.current
    if (!el) return
    let mounted = true, cleanup = () => {}

    // Defer WebGL setup & texture uploads until the container section nears the viewport.
    const boot = () => {
      if (!mounted) return
      let gl
      try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch { return }
      gl.setPixelRatio(Math.min(devicePixelRatio, 1.5))
      gl.shadowMap.enabled = true
      gl.shadowMap.type = THREE.PCFShadowMap
      gl.toneMapping = THREE.ACESFilmicToneMapping
      el.appendChild(gl.domElement)
      const scene = new THREE.Scene()
      const cam = new THREE.PerspectiveCamera(28, 1, 1, 3000)
      const pmrem = new THREE.PMREMGenerator(gl)
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
      scene.environment = envRT.texture
      scene.environmentIntensity = 0.55
      const sun = new THREE.DirectionalLight(0xfff0d0, 2.1)
      sun.position.set(90, 220, 150)
      sun.castShadow = true
      sun.shadow.mapSize.set(1024, 1024)
      Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, far: 600 })
      sun.shadow.radius = 3
      scene.add(sun, new THREE.HemisphereLight(0x8fa8ff, 0x1a1206, 0.7))

    const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, ...o })
    const steel = std(0x15398f, { metalness: 0.55, roughness: 0.42 })
    const steelDark = std(0x0b215c, { metalness: 0.5, roughness: 0.52 })
    const gold = std(0xe0ad4e, { metalness: 1, roughness: 0.28 })
    const goldTrim = std(0xc9983f, { metalness: 0.9, roughness: 0.34 })
    const navyAccent = std(0x0d2152, { metalness: 0.25, roughness: 0.46 })
    const disposableTextures = []
    const makeCanvasTex = (w, h, drawFn, repeat = [1, 1], isColor = true) => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      drawFn(c.getContext('2d'), w, h)
      const t = new THREE.CanvasTexture(c)
      if (isColor) t.colorSpace = THREE.SRGBColorSpace
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.repeat.set(repeat[0], repeat[1])
      t.anisotropy = 4
      disposableTextures.push(t)
      return t
    }
    const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat)
      m.position.set(x, y, z)
      m.castShadow = m.receiveShadow = true
      parent.add(m)
      return m
    }
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)

    // ---------- container ----------
    const container = new THREE.Group()
    scene.add(container)
    const shell = new THREE.Group()
    container.add(shell)
    const wall = (length, parent) => {
      const g = new THREE.Group()
      parent.add(g)
      mesh(box(length, H, 1.4), steel, g, 0, H / 2, 0)
      for (let x = -length / 2 + 5; x < length / 2 - 3; x += 9) mesh(box(4.2, H - 5, 2.8), steel, g, x, H / 2, 0)
      return g
    }
    mesh(box(L, 3, W), steelDark, shell, 0, -1.5, 0)
    wall(L, shell).position.z = -W / 2
    const end = wall(W, shell)
    end.rotation.y = Math.PI / 2
    end.position.x = -L / 2
    // near wall and roof arrive at shipment
    const front = wall(L, container)
    front.position.z = W / 2
    const roof = mesh(box(L, 1.6, W), steelDark, container, 0, H, 0)
    // frame
    const edges = []
    for (const y of [0, H]) for (const z of [-W / 2, W / 2]) edges.push([L + 3, 3, 3, 0, y, z])
    for (const x of [-L / 2, L / 2]) {
      for (const z of [-W / 2, W / 2]) edges.push([3.4, H + 3, 3.4, x, H / 2, z])
      for (const y of [0, H]) edges.push([3, 3, W, x, y, 0])
    }
    edges.forEach(([w, h, d, x, y, z]) => mesh(box(w, h, d), gold, shell, x, y, z))

    const doors = [-1, 1].map((side) => {
      const hinge = new THREE.Group()
      hinge.position.set(L / 2 + 1.5, 0, side * (W / 2 - 1.5))
      container.add(hinge)
      const leafW = W / 2 - 1.8
      const leaf = mesh(box(1.6, H - 3.6, leafW), steel, hinge, 0, H / 2, (-side * leafW) / 2)
      for (const z of [-6, 6]) mesh(box(1.1, H - 8, 1.1), gold, leaf, 1.4, 0, z)
      return { hinge, side }
    })

    // the logo, stamped on the side as a seal
    const seal = new THREE.Group()
    const [cx, cy] = MARK_CENTER
    const svg = new SVGLoader()
    MARK_TILES.forEach((t) => {
      const path = svg.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${t.d}"/></svg>`).paths[0]
      const geo = new THREE.ExtrudeGeometry(path.toShapes(), { depth: 14, bevelThickness: 3, bevelSize: 1.5, bevelSegments: 2 })
      geo.scale(1, -1, -1)
      geo.translate(-cx, cy, 14)
      seal.add(new THREE.Mesh(geo, gold))
    })
    container.add(seal)

    // ---------- procedural PBR cargo materials (zero stretched photos) ----------
    const kraftMap = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#c49a6c'
      ctx.fillRect(0, 0, w, h)
      // subtle horizontal corrugated fluting lines
      for (let y = 0; y < h; y += 6) {
        ctx.fillStyle = y % 12 === 0 ? 'rgba(92,58,28,0.08)' : 'rgba(255,236,204,0.06)'
        ctx.fillRect(0, y, w, 3)
      }
      // paper fiber flecks
      for (let i = 0; i < 650; i++) {
        const x = (i * 73) % w, y = (i * 137) % h
        ctx.fillStyle = i % 3 === 0 ? 'rgba(65,40,18,0.12)' : 'rgba(255,244,224,0.08)'
        ctx.fillRect(x, y, 2, 1)
      }
    }, [2, 2])
    const kraftBump = makeCanvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#808080'
      ctx.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? '#686868' : '#969696'
        ctx.fillRect(0, y, w, 2)
      }
    }, [2, 2], false)

    const burlapMap = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#a88454'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < w; i += 8) {
        ctx.fillStyle = i % 16 === 0 ? 'rgba(72,48,22,0.22)' : 'rgba(235,204,154,0.14)'
        ctx.fillRect(i, 0, 3, h)
        ctx.fillStyle = i % 16 === 0 ? 'rgba(235,204,154,0.14)' : 'rgba(72,48,22,0.2)'
        ctx.fillRect(0, i, w, 3)
      }
    }, [2.5, 2.5])
    const burlapBump = makeCanvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#606060'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < w; i += 8) {
        ctx.fillStyle = '#b4b4b4'
        ctx.fillRect(i, 0, 3, h)
        ctx.fillRect(0, i, w, 3)
      }
    }, [2.5, 2.5], false)

    const caneMap = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#b99364'
      ctx.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 12) {
        ctx.fillStyle = y % 24 === 0 ? '#8c663b' : '#cfa876'
        ctx.fillRect(0, y, w, 9)
        ctx.fillStyle = 'rgba(40,22,8,0.24)'
        ctx.fillRect(0, y + 9, w, 3)
      }
    }, [3, 1.5])

    const makeShippingLabel = (code, line) => makeCanvasTex(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#f5f0e4'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#0d2152'
      ctx.lineWidth = 6
      ctx.strokeRect(3, 3, w - 6, h - 6)
      // navy header bar
      ctx.fillStyle = '#0d2152'
      ctx.fillRect(10, 10, w - 20, 34)
      ctx.fillStyle = '#ecca74'
      ctx.font = 'bold 20px system-ui, sans-serif'
      ctx.fillText('KETHARTI', 20, 34)
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 14px system-ui, sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText(code, w - 20, 32)
      ctx.textAlign = 'left'
      // category line
      ctx.fillStyle = '#141a2b'
      ctx.font = 'bold 18px system-ui, sans-serif'
      ctx.fillText(line, 20, 74)
      // clean minimal barcode stripes
      ctx.fillStyle = '#141a2b'
      for (let x = 20; x < w - 20; x += 6) {
        const bw = (x * 7) % 5 === 0 ? 3 : 1.5
        ctx.fillRect(x, 90, bw, 22)
      }
    }, [1, 1])

    const kraft = std(0xd8c3a8, { map: kraftMap, bumpMap: kraftBump, bumpScale: 0.35, roughness: 0.88 })
    const kraftDark = std(0x9a7144, { map: kraftMap, bumpMap: kraftBump, bumpScale: 0.35, roughness: 0.9 })
    const wood = std(0xc09563, { map: kraftMap, bumpMap: kraftBump, bumpScale: 0.45, roughness: 0.86 })
    const woodDark = std(0x7d5630, { roughness: 0.88 })
    const burlap = std(0xdcc3a0, { map: burlapMap, bumpMap: burlapBump, bumpScale: 0.65, roughness: 0.95 })
    const cane = std(0xd7b78c, { map: caneMap, bumpMap: burlapBump, bumpScale: 0.45, roughness: 0.86 })
    const palmLeaf = std(0xe5d6b7, { map: kraftMap, bumpMap: kraftBump, bumpScale: 0.18, roughness: 0.78 })
    const drumBody = std(0x132b66, { metalness: 0.32, roughness: 0.42 })
    const tapeMat = std(0xd4a957, { metalness: 0.45, roughness: 0.42 })
    const strap = std(0x0b1f52, { metalness: 0.2, roughness: 0.5 })
    const labelPkg = std(0xffffff, { map: makeShippingLabel('EXP-01', 'PACKAGING'), roughness: 0.65 })
    const labelSpc = std(0xffffff, { map: makeShippingLabel('EXP-02', 'SPICES'), roughness: 0.65 })
    const labelAgr = std(0xffffff, { map: makeShippingLabel('EXP-03', 'AGRICULTURE'), roughness: 0.65 })
    const labelBio = std(0xffffff, { map: makeShippingLabel('EXP-04', 'BIODEGRADABLE'), roughness: 0.65 })
    const labelHnd = std(0xffffff, { map: makeShippingLabel('EXP-05', 'HANDICRAFT'), roughness: 0.65 })

    // ---------- 6 finished, architectural export cargo modules ----------
    const makers = [
      (g) => { // 0: Stitched export grain / jute sack
        mesh(new RoundedBoxGeometry(20, 18.5, 15.5, 4, 5.2), burlap, g, 0, 9.25, 0)
        // cinched fabric seam & gathered neck
        mesh(new THREE.CylinderGeometry(2.6, 5.2, 4.2, 20), burlap, g, 0, 19.6, 0)
        mesh(new THREE.CylinderGeometry(3.7, 2.5, 2.1, 18), burlap, g, 0, 22.1, 0)
        // brushed-gold twine tie
        mesh(new THREE.TorusGeometry(3.0, 0.55, 10, 24), goldTrim, g, 0, 19.5, 0).rotation.x = Math.PI / 2
        // woven navy badge patch on front
        mesh(box(9.5, 4.8, 0.4), labelAgr, g, 0, 10.5, 7.8)
      },
      (g) => { // 1: Sealed corrugated export master carton
        mesh(new RoundedBoxGeometry(21, 17.5, 19, 3, 0.9), kraft, g, 0, 8.75, 0)
        // center flap seam & kraft tape
        mesh(box(3.4, 0.35, 19.25), tapeMat, g, 0, 17.6, 0)
        mesh(box(3.4, 5.2, 0.35), tapeMat, g, 0, 15.0, 9.6)
        // twin navy export strapping bands
        for (const sx of [-6.4, 6.4]) {
          mesh(box(0.85, 18.0, 19.45), strap, g, sx, 8.8, 0)
        }
        // crisp printed export label
        mesh(box(9.2, 4.6, 0.35), labelPkg, g, 0, 9.5, 9.62)
      },
      (g) => { // 2: Banded woven handicraft hamper (closed lid, finished)
        mesh(new THREE.CylinderGeometry(10.6, 8.8, 13.5, 32), cane, g, 0, 6.75, 0)
        // base rim & brushed-gold hoops
        mesh(new THREE.TorusGeometry(9.0, 0.6, 10, 32), woodDark, g, 0, 0.6, 0).rotation.x = Math.PI / 2
        mesh(new THREE.TorusGeometry(9.9, 0.45, 10, 32), goldTrim, g, 0, 7.2, 0).rotation.x = Math.PI / 2
        // fitted woven lid + gold collar
        mesh(new THREE.CylinderGeometry(11.1, 11.1, 2.2, 32), wood, g, 0, 14.3, 0)
        mesh(new THREE.TorusGeometry(11.15, 0.42, 10, 32), goldTrim, g, 0, 13.3, 0).rotation.x = Math.PI / 2
        // arched gold handle clasp
        mesh(new THREE.TorusGeometry(2.2, 0.35, 8, 20, Math.PI), gold, g, 0, 15.4, 0)
        // front export tag (cleared past tapered cane radius at y=10.1)
        mesh(box(7.2, 3.6, 0.4), labelHnd, g, 0, 10.1, 10.25)
      },
      (g) => { // 3: Sealed navy & gold export spice drum
        mesh(new THREE.CylinderGeometry(9.2, 9.2, 19.5, 36), drumBody, g, 0, 9.75, 0)
        // top & bottom brushed-gold steel chimes
        mesh(new THREE.TorusGeometry(9.25, 0.68, 12, 36), gold, g, 0, 19.5, 0).rotation.x = Math.PI / 2
        mesh(new THREE.TorusGeometry(9.25, 0.55, 12, 36), goldTrim, g, 0, 0.55, 0).rotation.x = Math.PI / 2
        // recessed satin lid with center embossed crest disc
        mesh(new THREE.CylinderGeometry(8.7, 8.7, 0.5, 36), navyAccent, g, 0, 19.45, 0)
        mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.65, 28), gold, g, 0, 19.55, 0)
        // mid-drum gold retention ring + label
        mesh(new THREE.TorusGeometry(9.35, 0.35, 10, 36), goldTrim, g, 0, 10.0, 0).rotation.x = Math.PI / 2
        mesh(box(7.8, 4.2, 0.4), labelSpc, g, 0, 13.4, 9.3)
      },
      (g) => { // 4: Banded commercial stack of pressed areca plates
        for (let i = 0; i < 6; i++) {
          const y = 1.0 + i * 2.15
          mesh(new THREE.CylinderGeometry(10.0, 9.1, 1.45, 32), palmLeaf, g, 0, y, 0)
          mesh(new THREE.TorusGeometry(9.55, 0.22, 8, 32), kraftDark, g, 0, y + 0.65, 0).rotation.x = Math.PI / 2
        }
        // top kraft protective cover + cross-strapping
        mesh(new THREE.CylinderGeometry(10.2, 10.2, 0.5, 32), kraft, g, 0, 13.6, 0)
        mesh(box(20.6, 13.9, 1.2), strap, g, 0, 7.0, 0)
        mesh(box(1.2, 13.9, 20.6), strap, g, 0, 7.0, 0)
        mesh(box(8.8, 4.2, 0.35), labelBio, g, 0, 7.2, 10.25)
      },
      (g) => { // 5: Slatted timber export crate with gold corner brackets
        mesh(new RoundedBoxGeometry(20.5, 13.0, 17.5, 2, 0.4), kraftDark, g, 0, 6.5, 0)
        // horizontal outer timber slats
        for (const sy of [2.1, 6.5, 10.9]) {
          mesh(box(21.4, 2.7, 18.2), wood, g, 0, sy, 0)
        }
        // vertical corner battens
        for (const sx of [-9.9, 9.9]) {
          for (const sz of [-8.4, 8.4]) {
            mesh(box(2.1, 13.8, 2.1), woodDark, g, sx, 6.9, sz)
          }
        }
        // brushed-gold top edge frame
        mesh(box(21.6, 0.6, 18.4), goldTrim, g, 0, 13.6, 0)
        mesh(box(9.6, 4.6, 0.35), labelAgr, g, 0, 6.5, 9.35)
      },
    ]
    const cargo = []
    for (let i = 0; i < 18; i++) {
      const g = new THREE.Group()
      makers[i % 6](g)
      scene.add(g)
      const col = i % 6, row = Math.floor(i / 6)
      cargo.push({
        g,
        staged: new THREE.Vector3(-65 + col * 26 + (row % 2) * 6, -3, 52 + row * 25),
        // loaded: far end fills first
        loaded: new THREE.Vector3(-60 + col * 23.5, 0, -17 + row * 17),
        turn: Math.sin(i * 7.7) * 0.35,
      })
    }

    // sample on a plinth
    const sample = new THREE.Group()
    mesh(new THREE.CylinderGeometry(17, 20, 6, 40), gold, sample, 0, 0, 0)
    const sampleItem = new THREE.Group()
    makers[3](sampleItem)
    sampleItem.position.y = 3
    sample.add(sampleItem)
    scene.add(sample)

    // inspection light
    const scan = new THREE.Group()
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(80, 46), new THREE.MeshBasicMaterial({ color: 0xffd477, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }))
    sheet.rotation.y = Math.PI / 2
    sheet.position.set(0, 20, 77)
    scan.add(sheet)
    const line = new THREE.Mesh(box(1, 1, 80), new THREE.MeshBasicMaterial({ color: 0xffe9b0 }))
    line.position.set(0, -2, 77)
    scan.add(line)
    scene.add(scan)

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShadowMaterial({ opacity: 0.38 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -3.2
    ground.receiveShadow = true
    scene.add(ground)
    const grid = new THREE.GridHelper(900, 45, 0x2c4fb0, 0x142f80)
    grid.position.y = -3.4
    grid.material.transparent = true
    grid.material.opacity = 0.35
    scene.add(grid)

    // camera per stage: [azimuth, elevation, distance, target x, target z]
    const shots = [
      [0.55, 0.36, 430, 0, 0], [0.3, 0.3, 330, 30, 35], [0.2, 0.52, 440, 0, 32],
      [-0.28, 0.42, 410, 0, 45], [0.62, 0.38, 470, 6, 16], [0.2, 0.17, 400, 0, 0],
    ]

    let aspect = 1, wide = true
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight
      if (!w || !h) return
      gl.setSize(w, h)
      aspect = w / h
      wide = w >= 900
      cam.aspect = aspect
      // keep the scene clear of the text: right side on desktop, upper part on phones
      if (wide) cam.setViewOffset(w, h, -w * 0.19, 0, w, h)
      else cam.setViewOffset(w, h, 0, h * 0.13, w, h)
      cam.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()

    let p = progress.current, t = 0, last = 0
    // Pre-compile shaders offscreen before the scroll-linked animation begins.
    gl.render(scene, cam)
    const draw = (now) => {
      if (!last) last = now
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      t += dt
      p += (progress.current - p) * (1 - Math.exp(-9 * dt))

      // camera
      const f = clamp(p) * 5, i = Math.min(Math.floor(f), 4), k = ease(f - i)
      const [az, elv, dist, tx, tz] = shots[i].map((v, n) => v + (shots[i + 1][n] - v) * k)
      const d = dist * (wide ? Math.max(1, 1.55 / aspect) : Math.max(1, 0.92 / aspect))
      cam.position.set(tx + Math.sin(az) * Math.cos(elv) * d, 18 + Math.sin(elv) * d, tz + Math.cos(az) * Math.cos(elv) * d)
      cam.lookAt(tx, 20, tz)

      // 1 enquiry: the container is drawn up from the floor
      const build = 0.25 + 0.75 * span(p, 0, 0.14)
      shell.scale.y = build
      doors.forEach(({ hinge, side }) => {
        hinge.scale.y = build
        hinge.rotation.y = -side * 2.05 * (1 - span(p, 0.85, 0.90))
      })

      // 2 sample
      const show = span(p, 0.19, 0.26) * (1 - span(p, 0.38, 0.43))
      sample.visible = show > 0.01
      sample.position.set(55, 2 + Math.sin(t * 1.6) * 1.5, 66)
      sample.scale.setScalar(show * 1.35)
      sampleItem.rotation.y = t * 0.8

      // 3 production, then 5 loading
      cargo.forEach((c, n) => {
        const made = span(p, 0.4 + n * 0.007, 0.46 + n * 0.007)
        const load = span(p, 0.78 + n * 0.0035, 0.83 + n * 0.0035)
        c.g.visible = made > 0.01
        c.g.position.lerpVectors(c.staged, c.loaded, load)
        c.g.position.y += (1 - made) * 70 + Math.sin(Math.PI * load) * 34
        c.g.scale.setScalar(made * (1 - load * 0.08))
        c.g.rotation.y = c.turn * (1 - load)
      })

      // 4 inspection
      const sweep = clamp((p - 0.61) / 0.16)
      scan.visible = sweep > 0 && sweep < 1
      scan.position.x = -85 + sweep * 170

      // 5 shipment: close, seal, move off
      const close = span(p, 0.89, 0.93)
      front.visible = roof.visible = close > 0.01
      front.position.y = (1 - close) * 90
      roof.position.y = H + (1 - close) * 110
      const stamp = span(p, 0.93, 0.965)
      seal.visible = stamp > 0.01
      seal.position.set(0, H / 2, W / 2 + 3 + (1 - stamp) * 120)
      seal.scale.setScalar(0.15 + (1 - stamp) * 0.12)
      seal.rotation.z = (1 - stamp) * -2.4
      const leave = span(p, 0.985, 1) * 26
      container.position.x = leave
      if (p > 0.9) cargo.forEach((c) => { c.g.position.x += leave; c.g.visible = close < 0.99 })

      gl.render(scene, cam)
    }
      const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) last = 0
        gl.setAnimationLoop(e.isIntersecting ? draw : null)
      })
      io.observe(el)

      cleanup = () => {
        gl.setAnimationLoop(null); io.disconnect(); ro.disconnect()
        scene.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.bumpMap?.dispose(); o.material.dispose() } })
        disposableTextures.forEach((tx) => tx.dispose())
        envRT.dispose(); pmrem.dispose(); gl.dispose(); gl.forceContextLoss(); gl.domElement.remove()
      }
    }

    const lazyIo = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { lazyIo.disconnect(); boot() }
    }, { rootMargin: '500px 0px' })
    lazyIo.observe(el)

    return () => { mounted = false; lazyIo.disconnect(); cleanup() }
  }, [progress])

  return <div className="cs-stage" ref={host} role="img" aria-label="A shipping container being loaded and sealed" />
}
