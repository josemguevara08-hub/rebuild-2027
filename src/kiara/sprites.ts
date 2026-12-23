// Kiara dibujada. Todos sus clips empiezan y terminan en las mismas poses (parada, sentada, dormida),
// a la misma escala y sobre el mismo piso, así que una acción sigue de la otra sin fundidos ni cortes:
// este archivo solo decide por qué poses pasa. No sabe nada de React ni del cuarto 3D.

type Frame = [sx: number, sy: number, w: number, h: number, ox: number, oy: number]
/** Clip empacado. `t` dice qué dibujo toca en cada cuadro del tiempo original (los repetidos no se guardan). */
type Clip = {
  fps: number
  f: Frame[]
  t: number[]
  /** Caminatas: el ciclo va de a hasta b; `out[i]` es el cuadro gemelo por el que se sale a frenar. */
  a?: number
  b?: number
  out?: number[]
  /** Cuadro en que las patas se detienen. */
  end?: number
  /** Último cuadro de la caminata (después vienen los del puente). */
  stop?: number
  /** Paso del ciclo que más se parece a estar parada, y dónde empiezan los cuadros que lo unen con esa pose. */
  cut?: number
  br?: number
  /** Avance acumulado en el piso en cada cuadro (px), medido de la pata que apoya: así no patina. */
  s?: number[]
  /** Ritmo de la caminata: iguala la velocidad de los cinco dibujos. */
  rate?: number
  img?: HTMLImageElement
}
export type ClipName = 'giroF' | 'giroB' | 'p0' | 'p45' | 'p90' | 'n45' | 'n90' | 'sentarse' | 'sentarseF' | 'mirar' | 'ladear' | 'jadear' | 'dormir' | 'despertar' | 'beber' | 'parpadeo'
export type Posture = 'parada' | 'sentada' | 'dormida'
type Shown = { clip: ClipName; i: number; m: boolean }

/** Alto de Kiara parada, en pixeles de los cuadros. */
export const DOG_PX = 240

type Meta = Record<ClipName, Clip> & { giro: { F: [number, number][]; B: [number, number][]; unionF: number; unionB: number } }
let meta: Promise<Meta> | undefined
const ready = new Map<ClipName, Promise<void>>()
let clips: Meta | undefined

export async function loadClips(base: string, names: ClipName[]) {
  meta ??= fetch(`${base}kiara.json`).then((r) => r.json())
  clips = await meta
  await Promise.all(
    names.map((n) => {
      if (!ready.has(n)) {
        const img = new Image()
        img.src = `${base}${n}.webp`
        const p = img.decode().then(() => void (clips![n].img = img))
        p.catch(() => ready.delete(n)) // sin red: se vuelve a intentar la próxima vez
        ready.set(n, p)
      }
      return ready.get(n)!
    }),
  )
}
const has = (...n: ClipName[]) => n.every((x) => clips?.[x].img)

type Step =
  | { t: 'seg'; clip: ClipName; a: number; b: number; rate: number; m: () => boolean; say?: string; done?: () => void }
  | { t: 'loop'; clip: ClipName; a: number; b: number; out: number; dur: number; say?: string }
  | { t: 'hold'; dur: number; say?: string }
  | { t: 'walk'; to: () => { x: number; z: number }; stop: () => number; rate: number; say?: string }
  | { t: 'turn'; to: () => number; say?: string }
  | { t: 'call'; fn: () => void }

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const norm = (d: number) => ((d % 360) + 360) % 360
/** Diferencia con signo entre dos rumbos, de -180 a 180. */
const diff = (a: number, b: number) => norm(b - a + 180) - 180
/** Interpola en una tabla de pares ordenados por la primera columna. */
const tab = (t: [number, number][], x: number) => {
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + ((x - t[i - 1][0]) / (t[i][0] - t[i - 1][0])) * (t[i][1] - t[i - 1][1])
  return t[t.length - 1][1]
}

/**
 * Rumbos en el piso: 0 a la derecha, 90 hacia la cámara, 180 a la izquierda, 270 hacia el fondo.
 * Cada caminata cubre uno y su espejo.
 */
type Leg = { h: number; ux: number; uz: number; left: number; last: boolean; corner?: boolean }
const WALK: Record<number, [ClipName, boolean]> = { 0: ['p0', false], 45: ['p45', false], 90: ['p90', false], 135: ['p45', true], 180: ['p0', true], 225: ['n45', true], 270: ['n90', false], 315: ['n45', false] }

/** Metros libres que necesita por delante para doblar sin detenerse. */
const ROOM = 0.75

export class Kiara {
  x = 0
  z = 0
  posture: Posture = 'sentada'
  say = ''
  onIdle?: () => void
  /** Hacia dónde está orientado su cuerpo cuando está parada. */
  heading = 0
  /** Sentada o dormida: si está en espejo. */
  private mir = false
  private q: Step[] = []
  private cur?: Step
  private k = 0
  private hurry = 1
  private shown: Shown = { clip: 'ladear', i: 0, m: false }
  private blinkIn = 3
  private blinking = 0
  private time = 0
  private breath = 0
  private moving = 0 // velocidad actual, en metros por segundo
  private ph = 0 // cuadro dentro de la caminata
  private braking = -1
  private fit = 1
  private leg?: Leg
  /** Puente entre el paso y la pose parada: cuadros que faltan y hacia dónde va. */
  private bridge?: { k: number; into: boolean }
  /** Velocidad con que sigue avanzando mientras dobla. */
  private roll = 0
  /** Cuadro del puente al cruzar por el frente o la espalda. */
  private mid?: number
  private aim?: number
  private dir = 1

  /** Metros del cuarto por pixel de sus cuadros. */
  constructor(private scale = 0.95 / DOG_PX) {}

  // ── De una postura a otra ──
  private seg(clip: ClipName, a: number, b: number, rate: number, m: () => boolean, say?: string, done?: () => void): Step {
    return { t: 'seg', clip, a, b, rate, m, say, done }
  }
  private last(c: ClipName) {
    return clips![c].t.length - 1
  }
  private go(p: Posture, toward = 90): Step[] {
    const s: Step[] = []
    const from = this.posture
    if (from === p) return s
    if (from === 'dormida') s.push(this.seg('despertar', 0, this.last('despertar'), 1.1, () => this.mir, 'Despertando', () => (this.posture = 'sentada')))
    if (p === 'parada') {
      // Se levanta hacia donde va: de frente, o girando a uno de sus perfiles
      s.push({
        t: 'call',
        fn: () => {
          const side = this.mir ? 180 : 0
          const front = Math.abs(diff(90, toward)) <= Math.abs(diff(side, toward))
          const clip: ClipName = front ? 'sentarseF' : 'sentarse'
          this.q.unshift(this.seg(clip, this.last(clip), 0, 1.35, () => this.mir, undefined, () => {
            this.posture = 'parada'
            this.heading = front ? 90 : side
          }))
        },
      })
    } else if (from === 'parada') {
      s.push({
        t: 'call',
        fn: () => {
          const front = Math.abs(diff(this.heading, 90)) <= 50
          const to = front ? 90 : Math.abs(diff(this.heading, 0)) < Math.abs(diff(this.heading, 180)) ? 0 : 180
          const clip: ClipName = front ? 'sentarseF' : 'sentarse'
          this.q.unshift(
            { t: 'turn', to: () => to },
            this.seg(clip, 0, this.last(clip), 1.15, () => (front ? this.frontMir : to === 180), undefined, () => {
              this.mir = front ? this.frontMir : to === 180
              this.posture = 'sentada'
            }),
          )
        },
      })
    }
    if (p === 'dormida') s.push(this.seg('dormir', 0, this.last('dormir'), 0.95, () => this.mir, 'Acostándose', () => (this.posture = 'dormida')))
    return s
  }
  /** De frente, el dibujo puede venir de girar por la derecha o por la izquierda (espejo). */
  private get frontMir() {
    return this.shown.m
  }
  /** Empieza algo nuevo sin cortar lo que está a medias: termina el gesto (más rápido) o frena, y sigue. */
  private begin(build: () => Step[]) {
    this.q = []
    const c = this.cur
    const rest = (): Step => ({ t: 'call', fn: () => this.q.unshift(...build()) })
    if (!c || c.t === 'hold' || c.t === 'call') this.cur = undefined
    else if (c.t === 'walk') {
      // Va caminando: lo nuevo decide si dobla sobre la marcha o si frena primero
      const next = this.steady(build)
      if (next) {
        this.cur = next
        return
      }
      this.brake()
    } else if (c.t === 'loop') this.cur = this.seg(c.clip, c.out, this.last(c.clip), 1.5, this.mirNow())
    else if (c.t === 'seg') {
      this.hurry = 1.7
      // Iba entrando a un ciclo (jadear, beber): también le toca salir de él
      if (c.b !== 0 && c.b < this.last(c.clip)) this.q.push(this.seg(c.clip, clips![c.clip].b!, this.last(c.clip), 1.5, c.m))
    }
    this.q.push(rest())
  }
  private mirNow() {
    const m = this.shown.m
    return () => m
  }
  /** Si la siguiente orden también es caminar, cambia el destino sin detenerse. */
  private steady(build: () => Step[]): Step | undefined {
    const s = build()
    const i = s.findIndex((x) => x.t === 'walk')
    if (i !== 0 || this.braking >= 0 || this.bridge) return undefined
    this.q = s.slice(1)
    // El tramo de ahora se acorta: dobla en el siguiente paso que se preste
    if (this.leg) this.leg = { ...this.leg, last: false, left: 0 }
    return s[0]
  }
  private brake() {
    if (this.cur?.t === 'walk') this.cur = { ...this.cur, stop: () => 9 }
  }

  // ── Lo que sabe hacer ──
  sit(say = 'Sentada') {
    this.begin(() => [...this.go('sentada'), { t: 'hold', dur: rnd(2, 5), say }])
  }
  private gesture(clip: ClipName, say: string) {
    this.begin(() => [...this.go('sentada'), { t: 'call', fn: () => has(clip) && this.q.unshift(this.seg(clip, 0, this.last(clip), 1, () => this.mir, say)) }])
  }
  tilt() {
    this.gesture('ladear', 'Te mira con curiosidad')
  }
  lookAround() {
    this.gesture('mirar', 'Mirando alrededor')
  }
  happy(dur = 4) {
    this.begin(() => [
      ...this.go('sentada'),
      {
        t: 'call',
        fn: () => {
          const c = clips?.jadear
          if (!c?.img) return
          this.q.unshift(this.seg('jadear', 0, c.a!, 1, () => this.mir, 'Contenta, jadeando'), { t: 'loop', clip: 'jadear', a: c.a!, b: c.b!, out: c.b!, dur, say: 'Contenta, jadeando' }, this.seg('jadear', c.b!, this.last('jadear'), 1, () => this.mir))
        },
      },
    ])
  }
  sleep(now = false) {
    if (now) {
      this.posture = 'dormida'
      this.q = []
      this.cur = undefined
      this.shown = { clip: 'dormir', i: this.last('dormir'), m: this.mir }
      return
    }
    if (this.posture !== 'dormida') this.begin(() => this.go('dormida'))
  }
  walk(to: () => { x: number; z: number }, o: { stop?: number | (() => number); rate?: number; say?: string; then?: () => void } = {}) {
    this.begin(() => {
      const p = to()
      const toward = norm((Math.atan2(p.z - this.z, p.x - this.x) * 180) / Math.PI)
      return [...this.go('parada', toward), { t: 'walk', to, stop: typeof o.stop === 'function' ? o.stop : () => (o.stop as number) ?? 0.03, rate: o.rate ?? 1, say: o.say }, { t: 'call', fn: o.then ?? (() => this.sit()) }]
    })
  }
  drink(heading: 0 | 180) {
    this.begin(() => [
      ...this.go('parada', heading),
      { t: 'turn', to: () => heading },
      {
        t: 'call',
        fn: () => {
          const c = clips?.beber
          if (!c?.img) return
          const m = () => heading === 180
          this.q.unshift(this.seg('beber', 0, c.a!, 1, m, 'Tomando agua'), { t: 'loop', clip: 'beber', a: c.a!, b: c.b!, out: c.b!, dur: 3.5, say: 'Tomando agua' }, this.seg('beber', c.b!, this.last('beber'), 1, m))
        },
      },
      { t: 'call', fn: () => this.sit() },
    ])
  }
  get lapping() {
    const c = clips?.beber
    return this.shown.clip === 'beber' && !!c && this.cur?.t === 'loop'
  }
  get walking() {
    return this.cur?.t === 'walk'
  }
  get busy() {
    return !!this.cur || this.q.length > 0
  }

  // ── Tiempo ──
  private show(clip: ClipName, k: number, m: boolean) {
    const c = clips?.[clip]
    if (c?.img) this.shown = { clip, i: c.t[Math.max(0, Math.min(c.t.length - 1, Math.floor(k + 1e-6)))], m }
  }
  update(dt: number) {
    this.time += dt
    if (!clips) return
    // Las órdenes instantáneas no gastan cuadro: así dos acciones quedan pegadas
    for (let n = 0; n < 12 && (!this.cur || this.cur.t === 'call'); n++) {
      const c = this.cur ?? this.q.shift()
      this.k = 0
      this.cur = undefined
      if (!c) break
      if (c.t === 'call') c.fn()
      else this.cur = c
    }
    const c = this.cur
    if (!c) {
      this.rest(dt)
      this.onIdle?.()
      return
    }
    if (c.t === 'call') return
    if (c.say) this.say = c.say
    const end = () => {
      this.cur = undefined
      this.hurry = 1
    }
    if (c.t === 'hold') {
      this.k += dt
      this.rest(dt)
      if (this.k >= c.dur) end()
    } else if (c.t === 'seg') {
      if (!has(c.clip)) return // aún carga: espera en la pose actual
      // arranca y termina suave: los extremos son poses quietas
      const n = Math.abs(c.b - c.a)
      this.k += dt * clips[c.clip].fps * c.rate * this.hurry
      this.show(c.clip, c.a + Math.sign(c.b - c.a) * Math.min(n, this.k), c.m())
      if (this.k >= n) {
        c.done?.()
        end()
      }
    } else if (c.t === 'loop') {
      const w = clips[c.clip]
      this.k += dt
      const n = c.b - c.a
      const p = this.k * w.fps
      this.show(c.clip, c.a + (p % n), this.shown.m)
      if (this.k >= c.dur && p % n >= n - 1.5) end() // sale justo al cerrar una vuelta
    } else if (c.t === 'turn') {
      if (!has('giroF', 'giroB')) return
      if (this.turnTo(c.to(), dt, 1.25)) end()
    } else if (this.stride(c, dt)) end()
  }

  /** Gira sobre sus patas por el lado más corto. Devuelve true al llegar. */
  private turnTo(to: number, dt: number, rate: number) {
    if (this.mid === undefined && Math.abs(diff(this.heading, to)) < 0.01) {
      this.heading = to
      this.aim = undefined
      return true
    }
    if (this.aim !== to) this.startTurn(to)
    const fr = clips!.giroF.fps * rate * dt
    // Justo de frente o de espaldas el dibujo pasa a su espejo por unos cuadros puente
    if (this.mid !== undefined) {
      this.mid += fr
      const f = this.heading === 90
      const clip = f ? 'giroF' : 'giroB'
      const u = f ? clips!.giro.unionF : clips!.giro.unionB
      if (u + this.mid < clips![clip].t.length) {
        this.show(clip, u + this.mid, this.shown.m)
        return false
      }
      this.mid = undefined
      this.shown = { ...this.shown, m: !this.shown.m }
      this.pose(this.heading)
      return false
    }
    const h = this.heading
    const d = norm(this.dir * (to - h))
    const step = this.perFrame(h, this.dir) * fr
    for (const c of [90, 270]) {
      const e = norm(this.dir * (c - h))
      if (e > 0 && e <= step && e < d) {
        this.heading = c
        this.pose(c)
        this.mid = 0
        return false
      }
    }
    const done = step >= d
    this.heading = done ? to : norm(h + this.dir * step)
    this.pose(this.heading)
    if (done) this.aim = undefined
    return done
  }
  private startTurn(to: number) {
    this.aim = to
    const h = norm(this.heading)
    const d = diff(h, to)
    // La media vuelta la da de frente a ti, no de espaldas
    this.dir = Math.abs(Math.abs(d) - 180) < 12 ? (h < 90 || h >= 270 ? 1 : -1) : Math.sign(d)
    if (this.mid !== undefined || (h !== 90 && h !== 270)) return
    // Ya está de frente o de espaldas: si se va hacia el lado contrario de su dibujo, cruza primero
    const own = (h === 90) === this.shown.m ? 1 : -1
    if (own !== this.dir) this.mid = 0
  }
  /** Grados que avanza el dibujo del giro por cuadro: así conserva el ritmo de sus pasos. */
  private perFrame(h: number, dir: number) {
    const [t, a, , m] = this.half(h)
    // ¿el dibujo va hacia el centro (frente o espalda) o de regreso al perfil?
    const front = norm(h) <= 180
    const up = (front ? !m : m) === dir > 0 ? 1 : -1
    const e = 8
    const lo = Math.max(0, a - (up < 0 ? e : 1))
    const hi = Math.min(90, a + (up > 0 ? e : 1))
    return (hi - lo) / Math.max(1, tab(t, hi) - tab(t, lo))
  }
  private half(h: number): [[number, number][], number, ClipName, boolean] {
    const g = clips!.giro
    const x = norm(h)
    if (x === 90) return [g.F, 90, 'giroF', this.shown.m]
    if (x === 270) return [g.B, 90, 'giroB', this.shown.m]
    if (x < 90) return [g.F, x, 'giroF', false]
    if (x <= 180) return [g.F, 180 - x, 'giroF', true]
    if (x < 270) return [g.B, x - 180, 'giroB', true]
    return [g.B, 360 - x, 'giroB', false]
  }
  private pose(h: number) {
    const [t, a, clip, m] = this.half(h)
    this.show(clip, tab(t, a), m)
  }

  /** Planea en tramos rectos sobre los ocho rumbos: diagonal y luego derecho, como cruza un cuarto un perro. */
  private plan(dx: number, dz: number, stop: number): Leg {
    const dist = Math.hypot(dx, dz)
    const h = norm((Math.atan2(dz, dx) * 180) / Math.PI)
    const near = norm(Math.round(h / 45) * 45)
    if (Math.abs(diff(h, near)) < 11 || dist < 0.45) return { h: near, ux: dx / dist, uz: dz / dist, left: dist - stop, last: true }
    const ax = Math.abs(dx)
    const az = Math.abs(dz)
    const d = Math.min(ax, az)
    const diag: Leg = { h: norm((Math.atan2(Math.sign(dz), Math.sign(dx)) * 180) / Math.PI), ux: Math.sign(dx) * Math.SQRT1_2, uz: Math.sign(dz) * Math.SQRT1_2, left: d * Math.SQRT2, last: false }
    const rect: Leg = ax > az ? { h: dx > 0 ? 0 : 180, ux: Math.sign(dx), uz: 0, left: ax - d, last: false } : { h: dz > 0 ? 90 : 270, ux: 0, uz: Math.sign(dz), left: az - d, last: false }
    // Si uno de los dos tramos es muy corto, mejor va directo
    if (rect.left < 0.45 || diag.left < 0.45) return { h: near, ux: dx / dist, uz: dz / dist, left: dist - stop, last: true }
    // Empieza por el tramo que le queda más de frente
    const [one, two] = Math.abs(diff(this.heading, diag.h)) <= Math.abs(diff(this.heading, rect.h)) ? [diag, rect] : [rect, diag]
    return { ...one, corner: two.left < ROOM }
  }
  private stride(c: Extract<Step, { t: 'walk' }>, dt: number): boolean {
    const g = clips!
    const to = c.to()
    const dx = to.x - this.x
    const dz = to.z - this.z
    const dist = Math.hypot(dx, dz)
    const stop = c.stop()
    const halt = stop >= 9
    const go = (v: number, ux: number, uz: number) => {
      const s = v * dt
      this.x += ux * s
      this.z += uz * s
      return s
    }
    if (!has('giroF', 'giroB')) return false
    if (!this.leg) {
      if (dist <= stop + 0.02 || halt) return this.halt()
      this.leg = this.plan(dx, dz, stop)
      this.braking = -1
    }
    const l = this.leg
    const name = WALK[l.h][0]
    const w = g[name]
    if (!has(name)) return false
    const fr = dt * w.fps * c.rate * w.rate!
    // Metros que avanza entre dos cuadros, y su velocidad a paso completo
    const S = (p: number) => {
      const i = Math.min(w.s!.length - 2, Math.floor(p))
      return (w.s![i] + (w.s![i + 1] - w.s![i]) * Math.min(1, p - i)) * this.scale
    }
    const cruise = ((S(w.b!) - S(w.a!)) / (w.b! - w.a!)) * w.fps * c.rate * w.rate!

    // 1. Se orienta. Si ya venía andando, sigue avanzando en curva mientras dobla.
    if (this.heading !== l.h) {
      if (this.roll > 0) {
        const rad = (this.heading * Math.PI) / 180
        go(this.roll, Math.cos(rad), Math.sin(rad))
      }
      if (this.turnTo(l.h, dt, (this.roll > 0 ? 1.6 : 1.3) * Math.max(1, c.rate * 0.85))) {
        const rolling = this.roll > 0
        this.bridge = rolling ? { k: 0, into: true } : undefined
        this.ph = rolling ? w.cut! : 0
        this.moving = this.roll
        this.roll = 0
        if (rolling && !halt) {
          // La curva movió el punto de partida: ajusta la distancia que falta
          const n = this.plan(dx, dz, stop)
          this.leg = n.h === l.h ? n : { ...l, left: Math.max(0.05, dx * l.ux + dz * l.uz) }
        }
      }
      return false
    }

    const m = l.h === 90 || l.h === 270 ? this.shown.m : WALK[l.h][1]
    // 2. Puente de la pose parada al paso, o del paso a la pose parada
    if (this.bridge) {
      const b = this.bridge
      b.k += fr
      this.moving += (cruise * (b.into ? 1 : 0.6) - this.moving) * Math.min(1, dt * 8)
      l.left -= go(this.moving, l.ux, l.uz)
      const n = w.t.length - w.br!
      if (b.k < n) this.show(name, w.br! + (b.into ? n - 1 - Math.floor(b.k) : Math.floor(b.k)), m)
      else {
        this.bridge = undefined
        if (!b.into) {
          this.leg = undefined
          this.roll = this.moving
          this.leg = this.plan(dx, dz, stop)
          if (this.leg.h === l.h) this.heading = l.h
        }
      }
      return false
    }

    // 3. Camina derecho
    const was = this.ph
    this.ph += fr
    let adv = S(this.ph) - S(was)
    if (this.braking < 0) {
      if (l.last && !halt) {
        // Corrige poco a poco para llegar justo al punto
        l.left = dx * l.ux + dz * l.uz - stop
        if (dist > Math.max(0.12, stop) && Math.abs(diff(l.h, (Math.atan2(dz, dx) * 180) / Math.PI)) < 24) {
          const q = Math.min(1, dt * 3)
          l.ux += (dx / dist - l.ux) * q
          l.uz += (dz / dist - l.uz) * q
        } else if (dist > stop + 0.3 && Math.abs(diff(l.h, (Math.atan2(dz, dx) * 180) / Math.PI)) > 36) {
          // El destino se movió (la pelota): dobla hacia allá
          l.last = false
          l.left = 0
        }
      }
      if (this.ph >= w.b!) this.ph = w.a! + ((this.ph - w.b!) % (w.b! - w.a!))
      if (!halt && !l.last && !l.corner && l.left <= 0.1) {
        // Fin del tramo: ¿hay espacio para doblar andando, o mejor frena y gira?
        const n = this.plan(dx, dz, stop)
        if (n.h === l.h) this.leg = n
        else if (Math.abs(diff(l.h, n.h)) > 91 || n.left < ROOM) l.corner = true
        else if (this.ph >= w.a! && Math.abs(this.ph - w.cut!) < 1) this.bridge = { k: 0, into: false }
      } else if (halt || l.last || l.corner) {
        const i = Math.floor(this.ph)
        const o = w.out![Math.min(w.out!.length - 1, i)]
        // Distancia que recorre al frenar desde aquí
        const need = S(w.end!) - S(o)
        if (i * 24 >= 6 * w.fps && (halt || l.left <= need)) {
          this.ph = o + (this.ph - i)
          this.braking = this.ph
          this.fit = halt ? 1 : Math.max(0.1, Math.min(1.2, l.left / Math.max(0.01, need)))
          adv = 0
        }
      }
    }
    if (this.braking >= 0) {
      go((adv * this.fit) / dt, l.ux, l.uz)
      this.show(name, Math.min(this.ph, w.stop!), m)
      if (this.ph < w.stop!) return false
      this.halt()
      return halt || l.last // en una esquina, gira y sigue con el otro tramo
    }
    this.moving = adv / dt
    l.left -= go(this.moving, l.ux, l.uz)
    this.show(name, this.ph, m)
    return false
  }
  private halt() {
    this.leg = undefined
    this.moving = 0
    this.braking = -1
    this.ph = 0
    this.roll = 0
    this.bridge = undefined
    return true
  }

  private rest(dt: number) {
    if (this.posture === 'dormida') {
      this.say = 'Dormida'
      return this.show('dormir', 1e6, this.mir)
    }
    if (this.posture === 'parada') return
    this.say = 'Sentada'
    this.blinkIn -= dt
    if (this.blinkIn < 0) {
      this.blinking = 0.22
      this.blinkIn = Math.random() < 0.15 ? 0.5 : rnd(3, 8)
    }
    if (this.blinking > 0 && has('parpadeo')) {
      this.blinking -= dt
      const n = clips!.parpadeo.t.length
      this.show('parpadeo', (1 - Math.max(0, this.blinking) / 0.22) * n, this.mir)
    } else this.show('ladear', 0, this.mir)
  }

  /** Dibuja con las patas en (ax, ay). */
  draw(ctx: CanvasRenderingContext2D, ax: number, ay: number, scale = 1) {
    // Respiración: solo quieta, y entra y sale poco a poco para no brincar
    const quiet = (!this.cur || this.cur.t === 'hold') && this.posture !== 'parada'
    this.breath += ((quiet ? 1 : 0) - this.breath) * 0.06
    const br = this.breath * (this.posture === 'dormida' ? Math.sin(this.time * 2.1) * 0.014 : Math.sin(this.time * 2.6) * 0.005)
    const c = clips?.[this.shown.clip]
    if (!c?.img) return
    const [sx, sy, w, h, ox, oy] = c.f[this.shown.i]
    ctx.save()
    ctx.translate(ax, ay)
    ctx.scale(scale * (this.shown.m ? -1 : 1), scale * (1 + br))
    ctx.drawImage(c.img, sx, sy, w, h, ox, oy - h, w, h)
    ctx.restore()
  }
  /** Lo que apoya en el piso, para la sombra: ancho y centro respecto a sus patas. */
  get base(): [w: number, cx: number] {
    const f = clips?.[this.shown.clip].f[this.shown.i]
    if (!f) return [200, 0]
    return [f[2], (f[4] + f[2] / 2) * (this.shown.m ? -1 : 1)]
  }
}
