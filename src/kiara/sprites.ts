// Kiara dibujada: cuadros sacados de su hoja de personaje, animados. Este archivo carga los cuadros,
// los encadena sin saltos y decide cómo pasa de una postura a otra. No sabe nada de React ni de 3D.

type Frame = [sx: number, sy: number, w: number, h: number, ox: number, oy: number]
type ClipName = 'caminar' | 'sentarse' | 'ladear' | 'parpadeo' | 'jadear' | 'dormir' | 'beber'
type Clip = { fps: number; f: Frame[]; img?: HTMLImageElement }
export type Posture = 'parada' | 'sentada' | 'dormida'

/** Alto de Kiara parada, en pixeles de los cuadros. */
export const DOG_PX = 346
/** Clips dibujados con la cabeza hacia la izquierda; los demás miran a la derecha. */
const FACES_LEFT = new Set<ClipName>(['dormir', 'jadear'])

let meta: Promise<Record<ClipName, Clip>> | undefined
const ready = new Map<ClipName, Promise<void>>()
let clips: Record<ClipName, Clip> | undefined

export async function loadClips(base: string, names: ClipName[]) {
  meta ??= fetch(`${base}kiara.json`).then((r) => r.json())
  clips = await meta
  await Promise.all(
    names.map((n) => {
      if (!ready.has(n)) {
        const img = new Image()
        img.src = `${base}${n}.webp`
        ready.set(
          n,
          img.decode().then(() => {
            clips![n].img = img
          }),
        )
      }
      return ready.get(n)!
    }),
  )
}

type Step =
  | { t: 'seg'; clip: ClipName; a: number; b: number; rate: number; post?: Posture; say?: string }
  | { t: 'loop'; clip: ClipName; a: number; b: number; rate: number; dur: number; say?: string }
  | { t: 'hold'; clip: ClipName; i: number; dur: number; say?: string }
  | { t: 'walk'; to: () => { x: number; z: number }; stop: number; rate: number; say?: string }
  | { t: 'call'; fn: () => void }

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export class Kiara {
  x = 0
  z = 0
  /** 1 mira a la derecha, -1 a la izquierda. */
  dir = 1
  posture: Posture = 'sentada'
  say = ''
  onIdle?: () => void
  private q: Step[] = []
  private cur?: Step
  private k = 0
  private hurry = 1
  private shown: { clip: ClipName; i: number } = { clip: 'ladear', i: 0 }
  private prev?: { clip: ClipName; i: number; dir: number; a: number }
  private blinkIn = 3
  private blinking = 0
  private time = 0

  /** Metros por segundo a paso normal, para que las patas no patinen. */
  constructor(public speed = 0.5) {}

  // ── Guiones ──
  private go(p: Posture): Step[] {
    const s: Step[] = []
    if (this.posture === 'dormida' && p !== 'dormida') {
      s.push({ t: 'seg', clip: 'dormir', a: 44, b: 20, rate: 1.2, say: 'Despertando' })
      s.push({ t: 'seg', clip: 'dormir', a: 19, b: 0, rate: 1.2, post: 'sentada' })
    }
    if (p === 'parada' && this.posture !== 'parada') s.push({ t: 'seg', clip: 'sentarse', a: 29, b: 0, rate: 1.5, post: 'parada' })
    if (p !== 'parada' && this.posture === 'parada') s.push({ t: 'seg', clip: 'sentarse', a: 0, b: 29, rate: 1.1, post: 'sentada' })
    if (p === 'dormida' && this.posture !== 'dormida') s.push({ t: 'seg', clip: 'dormir', a: 0, b: 59, rate: 0.9, post: 'dormida', say: 'Acostándose' })
    this.posture = p
    return s
  }
  /** Empieza algo nuevo. Si va a media transición, la termina rápido antes de cambiar. */
  private begin(build: () => Step[]) {
    this.q = []
    if (this.cur?.t === 'seg') {
      this.hurry = 2
      const post = this.cur.post
      if (post) this.posture = post
      else if (this.cur.clip === 'dormir') {
        // iba despertando o a medio echarse: termina de sentarse
        this.posture = 'sentada'
        this.q.push({ t: 'seg', clip: 'dormir', a: 19, b: 0, rate: 1.6 })
      }
    } else {
      if (this.lapping) this.q.push({ t: 'seg', clip: 'beber', a: 50, b: 59, rate: 1.6 })
      this.cur = undefined
    }
    this.q.push(...build())
  }
  sit(say = 'Sentada') {
    this.begin(() => [...this.go('sentada'), { t: 'hold', clip: 'ladear', i: 0, dur: rnd(3, 6), say }])
  }
  tilt() {
    this.begin(() => [...this.go('sentada'), { t: 'seg', clip: 'ladear', a: 4, b: 29, rate: 1, say: 'Te mira con curiosidad' }])
  }
  happy(dur = 4) {
    this.begin(() => [...this.go('sentada'), ...this.pantSteps(dur)])
  }
  private pantSteps(dur: number): Step[] {
    return [
      { t: 'loop', clip: 'jadear', a: 2, b: 38, rate: 1, dur, say: 'Contenta, jadeando' },
      { t: 'seg', clip: 'jadear', a: 39, b: 59, rate: 1 },
    ]
  }
  sleep(now = false) {
    if (now) {
      this.posture = 'dormida'
      this.q = []
      this.cur = undefined
      this.shown = { clip: 'dormir', i: 59 }
      return
    }
    if (this.posture !== 'dormida') this.begin(() => this.go('dormida'))
  }
  walk(to: () => { x: number; z: number }, o: { stop?: number; rate?: number; say?: string; then?: () => void } = {}) {
    this.begin(() => [
      ...this.go('parada'),
      { t: 'walk', to, stop: o.stop ?? 0.03, rate: o.rate ?? 1, say: o.say },
      { t: 'call', fn: o.then ?? (() => this.sit()) },
    ])
  }
  drink(dir: number) {
    this.begin(() => [
      ...this.go('parada'),
      { t: 'call', fn: () => (this.dir = dir) },
      { t: 'seg', clip: 'beber', a: 0, b: 10, rate: 1, say: 'Tomando agua' },
      { t: 'loop', clip: 'beber', a: 11, b: 48, rate: 1.1, dur: 4.5, say: 'Tomando agua' },
      { t: 'seg', clip: 'beber', a: 49, b: 59, rate: 1 },
      { t: 'call', fn: () => this.sit() },
    ])
  }
  get lapping() {
    return this.shown.clip === 'beber' && this.shown.i > 10 && this.shown.i < 50
  }
  get walking() {
    return this.cur?.t === 'walk'
  }
  get busy() {
    return !!this.cur || this.q.length > 0
  }

  // ── Tiempo ──
  private show(clip: ClipName, i: number) {
    if (!clips?.[clip].img) return
    if (clip !== this.shown.clip) this.prev = { ...this.shown, dir: this.dir, a: 1 }
    this.shown = { clip, i }
  }
  update(dt: number) {
    this.time += dt
    if (this.prev && (this.prev.a -= dt / 0.14) <= 0) this.prev = undefined
    if (!this.cur) {
      this.cur = this.q.shift()
      this.k = 0
    }
    const c = this.cur
    if (!c) {
      this.rest(dt)
      this.onIdle?.()
      return
    }
    if (c.t === 'call') {
      this.cur = undefined
      c.fn()
      return
    }
    if (c.say) this.say = c.say
    const end = () => {
      this.cur = undefined
      this.hurry = 1
    }
    if (c.t === 'hold') {
      this.k += dt
      this.rest(dt)
      if (this.k >= c.dur) end()
      return
    }
    const clip = clips?.[c.t === 'walk' ? 'caminar' : c.clip]
    if (!clip?.img) return // aún carga: espera en la pose actual
    if (c.t === 'seg') {
      this.k += dt * clip.fps * c.rate * this.hurry
      const n = Math.abs(c.b - c.a)
      const i = Math.min(n, Math.floor(this.k))
      this.show(c.clip, c.a + Math.sign(c.b - c.a) * i)
      if (this.k >= n + 1) end()
    } else if (c.t === 'loop') {
      this.k += dt
      // va y viene para que el ciclo no brinque
      const n = c.b - c.a
      const p = Math.floor(this.k * clip.fps * c.rate) % (2 * n)
      this.show(c.clip, c.a + (p <= n ? p : 2 * n - p))
      if (this.k >= c.dur) end()
    } else {
      const to = c.to()
      const dx = to.x - this.x
      const dz = to.z - this.z
      const dist = Math.hypot(dx, dz)
      if (dist <= c.stop) return end()
      if (Math.abs(dx) > 0.04) this.dir = Math.sign(dx)
      const step = Math.min(dist - c.stop + 0.001, this.speed * c.rate * dt)
      this.x += (dx / dist) * step
      this.z += (dz / dist) * step
      this.k += dt * clip.fps * c.rate
      this.show('caminar', Math.floor(this.k) % clip.f.length)
    }
  }
  private rest(dt: number) {
    if (this.posture === 'dormida') {
      this.say = 'Dormida'
      return this.show('dormir', 59)
    }
    if (this.posture === 'parada') return this.show('sentarse', 0)
    this.say = 'Sentada'
    this.blinkIn -= dt
    if (this.blinkIn < 0) {
      this.blinking = 0.13
      this.blinkIn = Math.random() < 0.15 ? 0.3 : rnd(3, 9)
    }
    this.blinking -= dt
    if (this.blinking > 0) this.show('parpadeo', 1)
    else this.shown = { clip: 'ladear', i: 0 }
  }

  /** Dibuja con las patas en (ax, ay). */
  draw(ctx: CanvasRenderingContext2D, ax: number, ay: number, scale = 1) {
    // Respiración: casi nada despierta, un poco más hondo dormida. Los pies no se mueven.
    const still = !this.walking && !this.lapping
    const br = !still ? 0 : this.posture === 'dormida' ? Math.sin(this.time * 2.1) * 0.012 : Math.sin(this.time * 2.8) * 0.004
    const one = (s: { clip: ClipName; i: number }, dir: number, a: number) => {
      const c = clips?.[s.clip]
      if (!c?.img) return
      const [sx, sy, w, h, ox, oy] = c.f[s.i]
      const flip = (dir < 0) !== FACES_LEFT.has(s.clip) ? -1 : 1
      ctx.save()
      ctx.globalAlpha = a
      ctx.translate(ax, ay)
      ctx.scale(scale * flip, scale * (1 + br))
      ctx.drawImage(c.img, sx, sy, w, h, ox, oy - h, w, h)
      ctx.restore()
    }
    one(this.shown, this.dir, 1)
    if (this.prev && this.prev.clip !== 'parpadeo' && this.shown.clip !== 'parpadeo') one(this.prev, this.prev.dir, this.prev.a)
  }
  /** Ancho aproximado de lo que apoya en el piso, para la sombra. */
  get base() {
    const f = clips?.[this.shown.clip].f[this.shown.i]
    return f ? f[2] : 200
  }
}
