// El espacio de Kiara: un cuarto en 3D con su cama, su plato y su pelota, y ella dibujada adentro,
// con sombra real sobre el piso. Tocar el piso, la pelota, el plato o la cama le da algo que hacer.
import * as THREE from 'three'
import { DOG_PX, Kiara, loadClips } from './sprites'

const C = {
  line: '#3a2820', wall: '#e9dfcd', floor: '#d9c3a0', plank: '#c9b08a', base: '#f7f0e2', rug: '#c98f86', rugIn: '#e9d3c4',
  bed: '#2f6560', bedIn: '#efe6d6', bowl: '#f3ead9', water: '#8fc0cc', ball: '#d9a441', ballLine: '#fff6e2',
  skyDay: '#cfe4e6', skyNight: '#27364a', frame: '#fbf5e8', pot: '#b9694f', leaf: '#5f8560',
}
const HEIGHT = 0.95 // alto de Kiara en el cuarto
const M = HEIGHT / DOG_PX
const CW = 420
const CH = 300
const AX = CW / 2
const AY = CH - 18
const ROOM = { x: 1.35, z0: -0.75, z1: 0.75 }
const BED = { x: -0.92, z: -0.62 }
const BOWL = { x: 1.02, z: -0.5 }

export type Mundo = {
  step: (dt: number) => void
  go: { bed: () => void; bowl: () => void; play: () => void }
  setNight(v: boolean): void
  look(): void
  dispose(): void
  kiara: Kiara
}
export type MundoOpts = { base: string; night: boolean; still?: boolean; onSay?: (s: string) => void; onTouch?: () => void }

export async function createMundo(canvas: HTMLCanvasElement, o: MundoOpts): Promise<Mundo> {
  await loadClips(o.base, o.night ? ['dormir', 'ladear', 'parpadeo'] : ['ladear', 'parpadeo'])
  // Lo demás llega por orden de uso; mientras, ella espera sentada
  void loadClips(o.base, ['sentarseF', 'giroF', 'giroB', 'p0', 'p45', 'sentarse'])
    .then(() => loadClips(o.base, ['p90', 'n45', 'n90', 'mirar', 'jadear']))
    .then(() => loadClips(o.base, ['dormir', 'despertar', 'beber']))
    .catch(() => {})

  let night = o.night
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40)

  // ── Materiales: color plano con dos sombras y contorno café, como el trazo de su dibujo ──
  const trash: { dispose(): void }[] = []
  const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x)
  const grad = keep(new THREE.DataTexture(new Uint8Array([188, 188, 188, 255, 255, 255, 255, 255]), 2, 1, THREE.RGBAFormat))
  grad.minFilter = grad.magFilter = THREE.NearestFilter
  grad.needsUpdate = true
  const toon = (c: string) => keep(new THREE.MeshToonMaterial({ color: c, gradientMap: grad }))
  const ink = keep(new THREE.MeshBasicMaterial({ color: C.line, side: THREE.BackSide }))
  ink.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.009;')
  }
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = scene, line = true, cast = true) => {
    keep(geo)
    const m = new THREE.Mesh(geo, mat)
    m.castShadow = cast
    m.receiveShadow = true
    if (line) m.add(new THREE.Mesh(geo, ink))
    parent.add(m)
    return m
  }

  // ── Cuarto ──
  const floorMat = toon(C.floor)
  const floor = add(new THREE.PlaneGeometry(14, 9).rotateX(-Math.PI / 2), floorMat, scene, false, false)
  floor.position.z = 3.2
  const plankMat = keep(new THREE.MeshBasicMaterial({ color: C.plank }))
  for (let i = 0; i < 16; i++) add(new THREE.PlaneGeometry(14, 0.012).rotateX(-Math.PI / 2), plankMat, scene, false, false).position.set(0, 0.001, -1 + i * 0.42)
  const wallMat = toon(C.wall)
  add(new THREE.PlaneGeometry(14, 7), wallMat, scene, false, false).position.set(0, 3.5, -1.3)
  const trim = toon(C.base)
  add(new THREE.BoxGeometry(14, 0.13, 0.04), trim, scene, false).position.set(0, 0.065, -1.28)
  const rug = new THREE.Group()
  scene.add(rug)
  add(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2).scale(1.12, 1, 0.62), toon(C.rug), rug, false, false).position.y = 0.003
  add(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2).scale(1.0, 1, 0.53), toon(C.rugIn), rug, false, false).position.y = 0.005
  rug.position.z = 0.18
  // Ventana
  const win = new THREE.Group()
  win.position.set(0.42, 1.42, -1.27)
  scene.add(win)
  const frame = toon(C.frame)
  add(new THREE.BoxGeometry(0.98, 0.98, 0.05), frame, win)
  const sky = keep(new THREE.MeshBasicMaterial({ color: C.skyDay }))
  add(new THREE.PlaneGeometry(0.84, 0.84), sky, win, false, false).position.z = 0.03
  const moon = add(new THREE.CircleGeometry(0.1, 32), keep(new THREE.MeshBasicMaterial({ color: '#f5ecd2' })), win, false, false)
  moon.position.set(0.2, 0.2, 0.032)
  add(new THREE.BoxGeometry(0.035, 0.86, 0.03), frame, win, false).position.z = 0.04
  add(new THREE.BoxGeometry(0.86, 0.035, 0.03), frame, win, false).position.z = 0.04
  add(new THREE.BoxGeometry(1.12, 0.06, 0.14), frame, win).position.set(0, -0.51, 0.05)
  // Planta
  const plant = new THREE.Group()
  plant.position.set(1.62, 0, -0.98)
  scene.add(plant)
  add(new THREE.CylinderGeometry(0.15, 0.11, 0.25, 24).translate(0, 0.125, 0), toon(C.pot), plant)
  const leaf = toon(C.leaf)
  for (let i = 0; i < 7; i++) {
    const g = add(new THREE.SphereGeometry(1, 16, 10).scale(0.07, 0.26, 0.025).translate(0, 0.25, 0), leaf, plant)
    g.position.y = 0.22
    g.rotation.set(Math.sin(i * 2.4) * 0.45, i * 0.9, Math.cos(i * 2.4) * 0.6)
  }
  // Cama
  const bed = new THREE.Group()
  bed.position.set(BED.x, 0, BED.z)
  scene.add(bed)
  const bedMat = toon(C.bed)
  add(new THREE.TorusGeometry(0.52, 0.105, 16, 56).rotateX(Math.PI / 2).scale(1.05, 1, 0.72).translate(0, 0.105, 0), bedMat, bed)
  add(new THREE.CylinderGeometry(0.5, 0.5, 0.09, 48).scale(1.05, 1, 0.7).translate(0, 0.045, 0), toon(C.bedIn), bed, false)
  // Plato
  const bowl = new THREE.Group()
  bowl.position.set(BOWL.x, 0, BOWL.z)
  scene.add(bowl)
  const prof = [[0, 0], [0.17, 0], [0.19, 0.015], [0.165, 0.09], [0.145, 0.09], [0.135, 0.045], [0, 0.045]].map(([x, y]) => new THREE.Vector2(x, y))
  add(new THREE.LatheGeometry(prof, 40), toon(C.bowl), bowl)
  add(new THREE.CircleGeometry(0.142, 32).rotateX(-Math.PI / 2), toon(C.water), bowl, false, false).position.y = 0.07
  const ripple = add(new THREE.RingGeometry(0.045, 0.055, 32).rotateX(-Math.PI / 2), keep(new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0 })), bowl, false, false)
  ripple.position.set(-0.03, 0.073, 0.03)
  // Pelota
  const ball = new THREE.Group()
  const R = 0.085
  ball.position.set(0.52, R, 0.42)
  scene.add(ball)
  const spin = add(new THREE.SphereGeometry(R, 28, 18), toon(C.ball), ball)
  add(new THREE.TorusGeometry(R, 0.007, 8, 40), keep(new THREE.MeshBasicMaterial({ color: C.ballLine })), spin, false, false)
  add(new THREE.TorusGeometry(R, 0.007, 8, 40).rotateY(Math.PI / 2), keep(new THREE.MeshBasicMaterial({ color: C.ballLine })), spin, false, false)
  const vel = new THREE.Vector3()
  // Marca de donde tocaste
  const mark = add(new THREE.RingGeometry(0.07, 0.085, 40).rotateX(-Math.PI / 2), keep(new THREE.MeshBasicMaterial({ color: C.bed, transparent: true, opacity: 0 })), scene, false, false)
  mark.position.y = 0.012

  // ── Luz ──
  const hemi = new THREE.HemisphereLight('#fffaf0', '#e9d9bf', 1.5)
  const sun = new THREE.DirectionalLight('#fff2dc', 1.9)
  sun.position.set(-1.9, 3.6, 3.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.4, bottom: -2, near: 0.5, far: 11 })
  sun.shadow.bias = -0.001
  sun.shadow.radius = 5
  const lamp = new THREE.PointLight('#ffc27a', 0, 5, 1.5)
  lamp.position.set(-1.0, 1.25, 0.25)
  scene.add(hemi, sun, lamp)

  // ── Kiara: su dibujo sobre un plano que mira a la cámara ──
  const k = new Kiara()
  const cv = document.createElement('canvas')
  cv.width = CW
  cv.height = CH
  const ctx = cv.getContext('2d')!
  const tex = keep(new THREE.CanvasTexture(cv))
  tex.colorSpace = THREE.SRGBColorSpace
  tex.generateMipmaps = false
  tex.minFilter = THREE.LinearFilter
  const dogMat = keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, depthWrite: false, side: THREE.DoubleSide }))
  const dogGeo = keep(new THREE.PlaneGeometry(CW * M, CH * M).translate((CW / 2 - AX) * M, (AY - CH / 2) * M, 0))
  const dog = new THREE.Mesh(dogGeo, dogMat)
  dog.castShadow = true
  dog.renderOrder = 5
  dog.customDepthMaterial = keep(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide }))
  scene.add(dog)
  // Sombra de contacto bajo las patas
  const sc = document.createElement('canvas')
  sc.width = sc.height = 64
  const sg = sc.getContext('2d')!
  const gr = sg.createRadialGradient(32, 32, 2, 32, 32, 32)
  gr.addColorStop(0, 'rgba(50,34,22,.5)')
  gr.addColorStop(0.55, 'rgba(50,34,22,.22)')
  gr.addColorStop(1, 'rgba(50,34,22,0)')
  sg.fillStyle = gr
  sg.fillRect(0, 0, 64, 64)
  const contact = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    keep(new THREE.MeshBasicMaterial({ map: keep(new THREE.CanvasTexture(sc)), transparent: true, depthWrite: false })),
  )
  contact.renderOrder = 4
  scene.add(contact)

  // ── Qué hace ──
  const clampRoom = (x: number, z: number) => ({ x: Math.max(-ROOM.x, Math.min(ROOM.x, x)), z: Math.max(ROOM.z0, Math.min(ROOM.z1, z)) })
  const goBed = () => k.walk(() => ({ x: BED.x, z: BED.z }), { say: 'Va a su cama', then: () => k.sleep() })
  const goBowl = () => {
    // Siempre llega por la izquierda: a la derecha está la planta
    k.walk(() => ({ x: BOWL.x - 0.33, z: BOWL.z + 0.02 }), { stop: 0.01, say: 'Va por agua', then: () => k.drink(0) })
  }
  let chases = 0
  const chase = () => {
    // Va directo a la pelota desde donde esté; al alcanzarla la empuja con el hocico y la sigue
    k.walk(() => ball.position, {
      stop: () => (chases > 0 ? 0.12 : 0.36), // mientras juega no frena: la empuja y sigue
      rate: 1.6,
      say: 'Persiguiendo la pelota',
      then: () => (chases > 0 ? chase() : k.happy(5)),
    })
  }
  const nudge = () => {
    const dx = ball.position.x - k.x
    const dz = ball.position.z - k.z
    const near = Math.hypot(dx, dz)
    if (!k.walking || vel.lengthSq() > 0.09) return
    if (chases <= 0) {
      // Si nada más va pasando, la aparta con las patas en vez de atravesarla
      if (near < 0.24) vel.set((dx / near) * 0.7, 0, (dz / near) * 0.7)
      return
    }
    if (near > 0.42) return
    chases--
    const a = Math.atan2(dz, dx) + (Math.random() - 0.5) * 0.9
    const v = 1.3 + Math.random() * 0.7
    vel.set(Math.cos(a) * v, 0, Math.sin(a) * v)
  }
  const play = () => {
    chases = 3
    chase()
  }
  let idle = 5
  k.onIdle = () => {
    if (k.posture === 'dormida') return
    if (idle > 0) return
    idle = 5 + Math.random() * 7
    const r = Math.random()
    if (night && r < 0.5) goBed()
    else if (r < 0.4) k.walk(((p) => () => p)(clampRoom((Math.random() - 0.5) * 2, Math.random() * 0.8 - 0.1)), { say: 'Paseando' })
    else if (r < 0.52) k.tilt()
    else if (r < 0.68) k.lookAround()
    else if (r < 0.8) k.happy(4)
    else if (r < 0.92) goBowl()
    else play()
  }

  const ray = new THREE.Raycaster()
  const p2 = new THREE.Vector2()
  let taps = 0
  const onDown = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    p2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(p2, camera)
    // ¿A ella? Solo si el toque cae sobre el dibujo, no en el aire de alrededor
    const h = ray.intersectObject(dog)[0]
    if (h?.uv && ctx.getImageData(Math.floor(h.uv.x * CW), Math.floor((1 - h.uv.y) * CH), 1, 1).data[3] > 20) {
      o.onTouch?.()
      if (!o.still) taps++ % 2 ? k.happy(3.5) : k.tilt()
      return
    }
    if (o.still) return
    const near = (g: THREE.Object3D, rad: number) => {
      const c = g.position.clone()
      c.y += 0.08
      return ray.ray.distanceToPoint(c) < rad
    }
    if (near(ball, 0.17)) return play()
    if (near(bowl, 0.24)) return goBowl()
    if (near(bed, 0.5)) return goBed()
    const f = ray.intersectObject(floor, false)[0]
    if (!f) return
    const t = clampRoom(f.point.x, f.point.z)
    mark.position.x = t.x
    mark.position.z = t.z
    mark.scale.setScalar(0.6)
    ;(mark.material as THREE.MeshBasicMaterial).opacity = 0.9
    k.walk(() => t, { say: 'Va para allá' })
  }
  canvas.addEventListener('pointerdown', onDown)

  // ── Cámara ──
  const target = new THREE.Vector3(0, 0.5, 0)
  const off = new THREE.Vector3()
  let follow = 0
  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const halfW = camera.aspect < 0.8 ? 1.0 : camera.aspect < 1.6 ? 1.3 : 1.75
    const dist = Math.max(0.85 / tan, halfW / (tan * camera.aspect))
    const el = THREE.MathUtils.degToRad(17)
    target.y = camera.aspect < 0.8 ? 0.82 : 0.52
    off.set(0, Math.sin(el) * dist, Math.cos(el) * dist)
    follow = camera.aspect < 0.8 ? 0.62 : camera.aspect < 1.6 ? 0.45 : 0.15
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(() => {
    resize()
    if (o.still) frameOnce()
  })
  ro.observe(canvas)
  resize()

  const setNight = (v: boolean) => {
    night = v
    scene.background = new THREE.Color(v ? '#2a2f33' : C.wall)
    sky.color.set(v ? C.skyNight : C.skyDay)
    moon.visible = v
    hemi.intensity = v ? 0.62 : 1.5
    hemi.color.set(v ? '#a9b6cc' : '#fffaf0')
    sun.intensity = v ? 0.35 : 1.9
    lamp.intensity = v ? 0.75 : 0
    dogMat.color.set(v ? '#cbbfb4' : '#ffffff')
    if (o.still) frameOnce()
  }

  const sh = { x: 0.4, z: 0.3, cx: 0, cz: 0 }
  let first = true
  const place = () => {
    // El plano mira a la cámara en vertical; se compensa lo que la inclinación lo aplasta
    const inBed = Math.max(0, 1 - Math.hypot((k.x - BED.x) / 0.5, (k.z - BED.z) / 0.36))
    const y = Math.min(0.09, inBed * 0.4)
    dog.position.set(k.x, y, k.z)
    dog.scale.y = 1.045
    // La sombra gira con su cuerpo: a lo largo de perfil, hacia el fondo de frente. Cambia suave, igual que ella.
    const up = k.posture === 'parada'
    const [bw, bx] = k.base
    const a = (k.heading * Math.PI) / 180
    const sx = up ? 0.2 + 0.62 * Math.abs(Math.cos(a)) : bw * M * 1.02
    const sz = up ? 0.2 + 0.3 * Math.abs(Math.sin(a)) : 0.3
    const f = first ? 1 : 0.16
    first = false
    sh.x += (sx - sh.x) * f
    sh.z += (sz - sh.z) * f
    sh.cx += ((up ? 0 : bx * M) - sh.cx) * f
    sh.cz += ((up ? -0.13 * Math.abs(Math.sin(a)) : -0.05) - sh.cz) * f
    contact.position.set(k.x + sh.cx, y + 0.014, k.z + sh.cz)
    contact.scale.set(sh.x, 1, sh.z)
    ctx.clearRect(0, 0, CW, CH)
    k.draw(ctx, AX, AY)
    tex.needsUpdate = true
  }
  const aimCam = (dt: number) => {
    const s = 1 - Math.exp(-2 * dt)
    target.x += (k.x * follow - target.x) * s
    camera.position.copy(target).add(off)
    camera.lookAt(target)
  }
  const frameOnce = () => {
    k.update(0.016)
    place()
    aimCam(1)
    renderer.render(scene, camera)
  }
  const tmp = new THREE.Vector3()
  const world = (dt: number) => {
    nudge()
    if (vel.lengthSq() > 1e-4) {
      ball.position.addScaledVector(vel, dt)
      spin.rotateOnWorldAxis(tmp.set(vel.z, 0, -vel.x).normalize(), (vel.length() * dt) / R)
      vel.multiplyScalar(Math.exp(-1.5 * dt))
      if (Math.abs(ball.position.x) > 1.1) {
        ball.position.x = Math.sign(ball.position.x) * 1.1
        vel.x *= -0.6
      }
      if (ball.position.z > 0.7 || ball.position.z < -0.05) {
        ball.position.z = Math.max(-0.05, Math.min(0.7, ball.position.z))
        vel.z *= -0.6
      }
    }
    const mm = mark.material as THREE.MeshBasicMaterial
    if (mm.opacity > 0) {
      mm.opacity = Math.max(0, mm.opacity - dt)
      mark.scale.multiplyScalar(1 + dt)
    }
    const rm = ripple.material as THREE.MeshBasicMaterial
    rm.opacity = Math.max(0, rm.opacity - dt * 1.6)
    ripple.scale.multiplyScalar(1 + dt * 2)
    if (k.lapping && rm.opacity <= 0.05) {
      rm.opacity = 0.8
      ripple.scale.setScalar(0.6)
    }
  }

  setNight(night)
  if (night) {
    k.x = BED.x
    k.z = BED.z
    k.sleep(true)
  } else k.z = 0.15
  aimCam(10)

  let said = ''
  let last = 0
  const loop = (ms: number) => {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016)
    last = ms
    step(dt)
  }
  const step = (dt: number) => {
    if (!k.busy) idle -= dt
    k.update(dt)
    world(dt)
    place()
    aimCam(dt)
    renderer.render(scene, camera)
    if (k.say !== said) o.onSay?.((said = k.say))
  }
  // Solo trabaja mientras se ve
  let seen = true
  const run = () => renderer.setAnimationLoop(!o.still && seen && !document.hidden ? loop : null)
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    run()
  })
  io.observe(canvas)
  document.addEventListener('visibilitychange', run)
  if (o.still) frameOnce()
  run()

  return {
    kiara: k,
    /** Avanza el cuarto a mano (para revisarlo cuadro por cuadro). */
    step,
    go: { bed: goBed, bowl: goBowl, play },
    setNight,
    look: () => !o.still && !k.walking && k.posture !== 'dormida' && k.tilt(),
    dispose() {
      renderer.setAnimationLoop(null)
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', run)
      canvas.removeEventListener('pointerdown', onDown)
      trash.forEach((x) => x.dispose())
      renderer.dispose()
    },
  }
}
