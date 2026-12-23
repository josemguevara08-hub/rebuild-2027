// Kiara en la app: su cuarto en 3D (Inicio) y su versión chica que acompaña en las demás secciones.
// Es su dibujo, animado cuadro por cuadro; ver src/kiara/sprites.ts y src/kiara/mundo.ts.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Kiara as Sprite, loadClips } from './kiara/sprites'
import type { Mundo } from './kiara/mundo'

const base = `${import.meta.env.BASE_URL}kiara-v3/`

type KState = { night: boolean; still: boolean; act: '' | 'look' | 'happy'; n: number }
let s: KState = { night: false, still: false, act: '', n: 0 }
const ls = new Set<() => void>()
const emit = (next: Partial<KState>) => {
  s = { ...s, ...next }
  ls.forEach((l) => l())
}
export const kiara = {
  setNight(night: boolean) {
    if (s.night !== night) emit({ night })
  },
  /** Algo se registró: se pone contenta. */
  look: () => emit({ act: 'happy', n: s.n + 1 }),
  /** Se abre Claude o cambias de sección: ladea la cabeza. */
  face: () => emit({ act: 'look', n: s.n + 1 }),
  setStill(still: boolean) {
    if (s.still !== still) emit({ still })
  },
}
export function useKiaraIdle(enabled: boolean) {
  useEffect(() => kiara.setStill(!enabled), [enabled])
}
const useK = () =>
  useSyncExternalStore(
    (l) => {
      ls.add(l)
      return () => ls.delete(l)
    },
    () => s,
  )
const reduceQ = () => matchMedia('(prefers-reduced-motion: reduce)')
function useStill() {
  const { still } = useK()
  const [reduce, set] = useState(() => reduceQ().matches)
  useEffect(() => {
    const m = reduceQ()
    const f = () => set(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return still || reduce
}

/** Al tocarla aparece unos segundos el botón para hablar con Claude. */
function useHint(ms = 4200) {
  const [on, set] = useState(false)
  const t = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(t.current), [])
  return [
    on,
    () => {
      set(true)
      clearTimeout(t.current)
      t.current = setTimeout(() => set(false), ms)
    },
  ] as const
}
function Pill({ on, onClick, className }: { on: boolean; onClick: () => void; className: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      tabIndex={on ? 0 : -1}
      aria-hidden={!on}
      className={`absolute z-10 min-h-11 rounded-full border border-line bg-card px-4 text-[15px] whitespace-nowrap text-ink shadow-[0_2px_10px_rgb(0_0_0/0.08)] transition-[opacity,translate] duration-300 ease-[var(--ease)] ${className} ${on ? '' : 'pointer-events-none translate-y-1 opacity-0'}`}
    >
      Hablar con Claude
    </button>
  )
}

/** Su cuarto. Toca el piso, la pelota, el plato, la cama o a ella. */
export function KiaraCuarto({ onClaude, className = 'h-[270px]' }: { onClaude: () => void; className?: string }) {
  const k = useK()
  const still = useStill()
  const box = useRef<HTMLDivElement>(null)
  const mundo = useRef<Mundo | null>(null)
  const [state, setState] = useState<'carga' | 'lista' | 'falla'>('carga')
  const [say, setSay] = useState('')
  const [hint, showHint] = useHint()
  const hintRef = useRef(showHint)
  hintRef.current = showHint

  useEffect(() => {
    let off = false
    // Un lienzo nuevo por montaje: al desechar el motor 3D, su contexto no se puede reutilizar
    const canvas = document.createElement('canvas')
    canvas.className = 'block h-full w-full touch-manipulation'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', 'Kiara en su cuarto, con su cama, su plato y su pelota')
    box.current!.append(canvas)
    import('./kiara/mundo')
      .then((m) => (off ? null : m.createMundo(canvas, { base, night: s.night, still, onSay: setSay, onTouch: () => hintRef.current() })))
      .then((m) => {
        if (!m) return
        if (off) return m.dispose()
        m.setNight(s.night)
        mundo.current = m
        setState('lista')
      })
      .catch(() => !off && setState('falla'))
    return () => {
      off = true
      mundo.current?.dispose()
      mundo.current = null
      canvas.remove()
    }
  }, [still])
  useEffect(() => mundo.current?.setNight(k.night), [k.night])

  if (state === 'falla') return null
  return (
    <div className={`relative overflow-hidden rounded-[20px] border border-line bg-soft ${className}`}>
      <div ref={box} className={`absolute inset-0 transition-opacity duration-500 ${state === 'lista' ? '' : 'opacity-0'}`} />
      {state === 'lista' && !still && <p className={`pointer-events-none absolute top-3 left-4 text-[14px] ${k.night ? 'text-[#f0ece3]' : 'text-[#5f584d]'}`}>{say}</p>}
      <button type="button" onClick={showHint} className="sr-only">
        Saludar a Kiara
      </button>
      <Pill on={hint} onClick={onClaude} className="right-3 bottom-3" />
    </div>
  )
}

/** Kiara chica: sentada (o dormida de noche), con su sombra. */
export function Kiara({ h = 96, onClick, paused = false, label = 'Kiara' }: { h?: number; onClick: () => void; paused?: boolean; label?: string }) {
  const k = useK()
  const still = useStill()
  const cv = useRef<HTMLCanvasElement>(null)
  const dog = useRef<Sprite | null>(null)
  const [hint, showHint] = useHint()
  const w = Math.round(h * 1.2)
  const SC = (h * 0.95) / 254

  useEffect(() => {
    if (paused) return
    const c = cv.current!
    const dpr = Math.min(devicePixelRatio, 3)
    c.width = w * dpr
    c.height = h * dpr
    const ctx = c.getContext('2d')!
    const d = (dog.current ??= new Sprite())
    let raf = 0
    let last = 0
    let off = false
    let idle = 8
    if (s.night) d.sleep(true)
    const paint = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.imageSmoothingQuality = 'high'
      d.draw(ctx, w / 2, h - 4, SC)
    }
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (t - last < 30) return
      const dt = Math.min(0.06, (t - last) / 1000)
      last = t
      if (!d.busy && d.posture === 'sentada' && (idle -= dt) < 0) {
        idle = 9 + Math.random() * 12
        const r = Math.random()
        if (r < 0.4) d.lookAround()
        else if (r < 0.75) d.tilt()
        else d.happy(3)
      }
      d.update(dt)
      paint()
    }
    loadClips(base, s.night ? ['dormir', 'ladear', 'parpadeo'] : ['ladear', 'parpadeo'])
      .then(() => {
        if (off) return
        if (still) {
          d.update(0.016)
          return paint()
        }
        void loadClips(base, ['jadear', 'mirar', 'dormir', 'despertar']).catch(() => {})
        raf = requestAnimationFrame(loop)
      })
      .catch(() => {})
    return () => {
      off = true
      cancelAnimationFrame(raf)
    }
  }, [paused, still, h, w, SC])

  useEffect(() => {
    if (still || paused) return
    if (k.night) dog.current?.sleep()
    else if (dog.current?.posture === 'dormida') dog.current.sit()
  }, [k.night, still, paused])
  useEffect(() => {
    const d = dog.current
    if (!k.n || still || paused || !d || d.posture === 'dormida') return
    if (k.act === 'happy') d.happy(2.5)
    else d.tilt()
  }, [k.n, k.act, still, paused])

  const tap = () => {
    if (!still) dog.current?.tilt()
  }
  return (
    <div className="relative" style={{ width: w, height: h }}>
      <span className="kia-shadow" aria-hidden="true" />
      <canvas ref={cv} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      <button type="button" aria-label={label} onPointerDown={tap} onClick={showHint} className="absolute inset-0 cursor-pointer rounded-[40%] border-0 bg-transparent p-0 [-webkit-tap-highlight-color:transparent]" />
      <Pill on={hint} onClick={onClick} className="right-[88%] bottom-[34%]" />
    </div>
  )
}
