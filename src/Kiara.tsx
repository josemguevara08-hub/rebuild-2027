// Kiara: su pose sentada está separada en capas (cuerpo, nuca, dos orejas, cabeza y ojos dibujados)
// para animarla con GSAP sin cambiar su dibujo. En reposo respira, parpadea a intervalos irregulares
// y a veces mueve una oreja. Al tocarla mira hacia el punto, levanta la oreja doblada y ladea la cabeza,
// o acerca el hocico a olfatear; los gestos se alternan y se enlazan desde donde va el anterior.
// Las demás poses (trote, echada) siguen siendo una imagen. Con movimiento reducido se queda quieta.
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as RPointerEvent } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

export type Pose = 'sentada' | 'frente' | 'tresCuartos' | 'perfilDer' | 'perfilIzq' | 'echada' | 'espalda' | 'espaldaTres'
type Act = '' | 'trot' | 'look' | 'face'
type KState = { base: Pose; pose: Pose; act: Act; n: number; still: boolean }

let s: KState = { base: 'sentada', pose: 'sentada', act: '', n: 0, still: false }
const ls = new Set<() => void>()
const emit = (next: Partial<KState>) => {
  s = { ...s, ...next, n: s.n + 1 }
  ls.forEach((l) => l())
}
let timer: ReturnType<typeof setTimeout> | undefined
function act(pose: Pose, a: Act, ms: number) {
  clearTimeout(timer)
  emit({ pose, act: a })
  timer = setTimeout(() => emit({ pose: s.base, act: '' }), ms)
}

export const kiara = {
  setBase(base: Pose) {
    if (s.base !== base) emit({ base, pose: base, act: '' })
  },
  /** Al cambiar de sección trota un momento de perfil y vuelve a sentarse. */
  trot(dir: number) {
    if (s.base === 'echada' || s.still) return
    act(dir > 0 ? 'perfilDer' : 'perfilIzq', 'trot', 760)
  },
  /** Algo se registró: voltea con curiosidad. */
  look() {
    act(s.base, 'look', 2400)
  },
  /** Se abre Claude: te mira de frente. */
  face() {
    act(s.base, 'face', 2000)
  },
  setStill(still: boolean) {
    if (s.still !== still) emit({ still })
  },
}

/** Compatibilidad: el reposo ahora vive dentro de Kiara; esto solo respeta el ajuste de movimiento. */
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

// Geometría del lienzo de capas (unidades de la hoja recortada, 260 × 450).
const VW = 260
const VH = 450
const pct = (x: number, y: number) => `${((x / VW) * 100).toFixed(2)}% ${((y / VH) * 100).toFixed(2)}%`
const HEAD_PIVOT = pct(108, 173)
const HEAD_CENTER = { x: 92, y: 105 }
const EARU_PIVOT = pct(160, 93)
const EARF_PIVOT = pct(100, 25)
const GROUND = pct(105, 439)
const EYES = [
  { cx: 83.5, cy: 70, rx: 6.8, ry: 9.3, a: -12 },
  { cx: 123, cy: 88, rx: 7.8, ry: 11.2, a: -15 },
]
const LID = '#5d5451'
const RIG = ['cuerpo', 'nuca', 'orejaDoblada', 'orejaArriba', 'cabeza']
const base = import.meta.env.BASE_URL
export const KIARA_ASSETS = [...RIG.map((n) => `${base}kiara/rig/${n}.webp`), ...['perfilDer', 'perfilIzq', 'echada'].map((p) => `${base}kiara/${p}.webp`)]

const reducedQuery = '(prefers-reduced-motion: reduce)'
const clamp = gsap.utils.clamp(-1, 1)

type Rig = {
  react: (dx: number, dy: number, kind?: 'tilt' | 'sniff' | 'face') => void
}

export function Kiara({
  h = 96,
  onClick,
  label = 'Kiara',
  className = '',
  pill = 'left',
  paused = false,
}: {
  h?: number
  onClick?: () => void
  label?: string
  className?: string
  pill?: 'left' | 'below'
  paused?: boolean
}) {
  const k = useK()
  const root = useRef<HTMLDivElement>(null)
  const rig = useRef<Rig | null>(null)
  const [hint, setHint] = useState(false)
  const hintTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const unit = h / VH
  const w = h * (VW / VH)
  const lying = k.base === 'echada'
  const imagePose = k.pose !== k.base || lying
  const imgPose = lying ? 'echada' : k.pose
  const SCALE: Partial<Record<Pose, number>> = { echada: 0.62, perfilDer: 0.6, perfilIzq: 0.6 }

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      const [body, headBreath, head, earF, earU, shadow, img] = ['.k-body', '.k-hb', '.k-head', '.k-earF', '.k-earU', '.k-shadow', '.k-img'].map((sel) => q(sel)[0])
      const pupils = q('.k-pupil')
      const shines = q('.k-shine')
      const lids = q('.k-lid')
      gsap.set(head, { transformOrigin: HEAD_PIVOT })
      gsap.set(earF, { transformOrigin: EARF_PIVOT })
      gsap.set(earU, { transformOrigin: EARU_PIVOT })
      gsap.set(body, { transformOrigin: GROUND })
      gsap.set(lids, { scaleY: 0, transformOrigin: '50% 0%' })

      const mm = gsap.matchMedia()
      mm.add({ reduce: reducedQuery, ok: '(prefers-reduced-motion: no-preference)' }, (c, contextSafe) => {
        const { reduce } = c.conditions as { reduce: boolean; ok: boolean }
        if (reduce || k.still || paused) {
          rig.current = { react: () => {} }
          return
        }
        // Respiración: el pecho sube y la cabeza lo acompaña; la sombra se encoge apenas.
        const breath = gsap.timeline({ repeat: -1, yoyo: true, defaults: { duration: 2.2, ease: 'sine.inOut' } })
        breath.to(body, { scaleY: 1.013, scaleX: 1.004 }, 0).to(headBreath, { y: -1.5 * unit }, 0).to(shadow, { scaleX: 0.985, opacity: 0.92 }, 0)
        if (img) gsap.to(img, { scaleY: lying ? 1.025 : 1.012, duration: lying ? 2.8 : 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 100%' })

        let busy: gsap.core.Timeline | null = null
        const isBusy = () => !!busy && busy.isActive()
        const rnd = gsap.utils.random

        const blink = (double = false) => {
          if (gsap.getProperty(lids[0], 'scaleY') as number > 0.2) return
          const tl = gsap.timeline()
          tl.to(lids, { scaleY: 1, duration: 0.07, ease: 'power2.in' }).to(lids, { scaleY: 0, duration: 0.12, ease: 'power2.out' })
          if (double) tl.to(lids, { scaleY: 1, duration: 0.06, ease: 'power2.in' }, '+=0.12').to(lids, { scaleY: 0, duration: 0.12, ease: 'power2.out' })
        }
        let blinkCall: gsap.core.Tween
        const scheduleBlink = () => {
          blinkCall = gsap.delayedCall(rnd(1.8, 6.5), () => {
            blink(Math.random() < 0.18)
            scheduleBlink()
          })
        }
        scheduleBlink()

        let earCall: gsap.core.Tween
        const scheduleEar = () => {
          earCall = gsap.delayedCall(rnd(5, 13), () => {
            if (!isBusy()) {
              if (Math.random() < 0.6)
                gsap.timeline().to(earU, { rotation: -7, duration: 0.09, ease: 'power2.out' }).to(earU, { rotation: 2, duration: 0.12 }).to(earU, { rotation: 0, duration: 0.4, ease: 'sine.out' })
              else gsap.timeline().to(earF, { rotation: 8, duration: 0.14, ease: 'power2.out' }).to(earF, { rotation: -2, duration: 0.16 }).to(earF, { rotation: 0, duration: 0.45, ease: 'sine.out' })
            }
            scheduleEar()
          })
        }
        scheduleEar()

        let glanceCall: gsap.core.Tween
        const scheduleGlance = () => {
          glanceCall = gsap.delayedCall(rnd(8, 17), () => {
            if (!isBusy()) {
              const gx = rnd(-1.4, 1.4)
              const gy = rnd(-0.8, 1)
              gsap
                .timeline()
                .to(pupils, { x: gx, y: gy, duration: 0.16, ease: 'power3.out' })
                .to(shines, { x: gx * 1.3, y: gy * 1.3, duration: 0.16, ease: 'power3.out' }, '<')
                .to([pupils, shines], { x: 0, y: 0, duration: 0.5, ease: 'sine.inOut' }, `+=${rnd(0.7, 1.5)}`)
            }
            scheduleGlance()
          })
        }
        scheduleGlance()

        let side = 1
        let turn = 0
        const react = contextSafe!((dx: number, dy: number, kind?: 'tilt' | 'sniff' | 'face') => {
          const g = kind ?? (turn++ % 2 === 0 ? 'tilt' : 'sniff')
          busy?.kill()
          const len = Math.hypot(dx, dy) || 1
          const ex = (dx / len) * Math.min(1, len / 40) * 1.7
          const ey = (dy / len) * Math.min(1, len / 40) * 1.5
          const tl = gsap.timeline({ defaults: { overwrite: 'auto' } })
          busy = tl
          // 1. los ojos van primero
          tl.to(pupils, { x: ex, y: ey, duration: 0.16, ease: 'power3.out' }, 0).to(shines, { x: ex * 1.35, y: ey * 1.35, duration: 0.16, ease: 'power3.out' }, 0)
          if (g === 'face') {
            tl.to(earF, { rotation: 10, duration: 0.24, ease: 'back.out(2)' }, 0.1)
              .to(head, { rotation: 0, x: 0, y: -1 * unit, scale: 1, duration: 0.5, ease: 'power2.out' }, 0.1)
              .to(earF, { rotation: 0, duration: 0.9, ease: 'sine.inOut' }, '+=0.9')
              .to(head, { y: 0, duration: 0.9, ease: 'sine.inOut' }, '<')
              .to([pupils, shines], { x: 0, y: 0, duration: 0.7, ease: 'sine.inOut' }, '<0.15')
            return
          }
          if (g === 'tilt') {
            if (Math.abs(dx) < 10) side = -side
            else side = dx > 0 ? 1 : -1
            const ang = side * (8 + Math.min(Math.abs(dx), 70) / 70 * 4)
            // 2. levanta la oreja doblada; 3. ladea la cabeza hacia ese lado
            tl.to(earF, { rotation: 14, duration: 0.22, ease: 'back.out(2.2)' }, 0.12)
              .to(earU, { rotation: side * -5, duration: 0.3, ease: 'power2.out' }, 0.16)
              .to(head, { rotation: ang, x: side * 1.5 * unit, y: -0.5 * unit, scale: 1, duration: 0.55, ease: 'back.out(1.5)' }, 0.24)
              // sostiene la mirada
              .to(earF, { rotation: 11, duration: 0.5, ease: 'sine.inOut' }, '+=0.15')
              // 4. vuelve despacio
              .to(head, { rotation: 0, x: 0, y: 0, duration: 1.15, ease: 'sine.inOut' }, '+=0.45')
              .to(earF, { rotation: 0, duration: 1.0, ease: 'sine.inOut' }, '<0.1')
              .to(earU, { rotation: 0, duration: 0.9, ease: 'sine.inOut' }, '<')
              .to([pupils, shines], { x: 0, y: 0, duration: 0.8, ease: 'sine.inOut' }, '<0.3')
            return
          }
          // Olfatear: acerca el hocico hacia el punto, entrecierra los ojos y husmea.
          const nx = clamp(dx / 60) * 5 * unit
          const ny = (2.5 + clamp(dy / 80) * 3) * unit
          tl.to(earF, { rotation: 6, duration: 0.25, ease: 'power2.out' }, 0.1)
            .to(head, { x: nx, y: ny, rotation: clamp(dx / 60) * 4, scale: 1.035, duration: 0.5, ease: 'power2.inOut' }, 0.14)
            .to(lids, { scaleY: 0.38, duration: 0.25, ease: 'sine.inOut' }, 0.4)
            .to(head, { y: `+=${0.9 * unit}`, duration: 0.08, ease: 'sine.inOut', yoyo: true, repeat: 5 }, '>-0.05')
            .to(shadow, { x: nx * 0.4, duration: 0.5, ease: 'sine.inOut' }, 0.14)
            .to(lids, { scaleY: 0, duration: 0.3, ease: 'sine.out' }, '+=0.2')
            .to(head, { x: 0, y: 0, rotation: 0, scale: 1, duration: 1.05, ease: 'sine.inOut' }, '<')
            .to(shadow, { x: 0, duration: 1.05, ease: 'sine.inOut' }, '<')
            .to(earF, { rotation: 0, duration: 0.9, ease: 'sine.inOut' }, '<0.1')
            .to([pupils, shines], { x: 0, y: 0, duration: 0.8, ease: 'sine.inOut' }, '<0.2')
        })
        rig.current = { react: react as Rig["react"] }
        return () => {
          blinkCall?.kill()
          earCall?.kill()
          glanceCall?.kill()
          busy?.kill()
          gsap.set([head, earF, earU, pupils, shines, lids, body, headBreath, shadow].filter(Boolean), { clearProps: 'x,y,rotation,scale' })
          gsap.set(lids, { scaleY: 0 })
        }
      })
      return () => mm.revert()
    },
    { scope: root, dependencies: [k.still, paused, lying, imagePose, h], revertOnUpdate: true },
  )

  // Reacciones que vienen de la app (registrar algo, abrir Claude)
  useEffect(() => {
    if (k.act === 'look') rig.current?.react(-50, -70, 'tilt')
    if (k.act === 'face') rig.current?.react(0, 40, 'face')
  }, [k.n, k.act])

  const tap = (e: RPointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * VW
    const y = ((e.clientY - r.top) / r.height) * VH
    rig.current?.react(x - HEAD_CENTER.x, y - HEAD_CENTER.y)
    showHint()
  }
  const showHint = () => {
    if (!onClick) return
    setHint(true)
    clearTimeout(hintTimer.current)
    hintTimer.current = setTimeout(() => setHint(false), 4200)
  }
  useEffect(() => () => clearTimeout(hintTimer.current), [])

  const layer = 'pointer-events-none absolute inset-0 h-full w-full select-none'
  return (
    <div ref={root} className={`kia relative inline-block ${className}`} style={{ width: w, height: h }}>
      {/* Suelo: sombra amplia y contacto bajo las patas */}
      <span className="k-shadow kia-shadow" aria-hidden="true" />
      <button
        type="button"
        aria-label={label}
        onPointerDown={tap}
        onClick={(e) => {
          if (e.detail === 0) {
            rig.current?.react(0, 40)
            showHint()
          }
        }}
        className="absolute inset-0 cursor-pointer rounded-[40%] border-0 bg-transparent p-0 [-webkit-tap-highlight-color:transparent]"
      >
        <span className={`k-rig ${layer} transition-opacity duration-150 ${imagePose ? 'opacity-0' : ''}`}>
          <img className={`k-body ${layer} will-change-transform`} src={`${base}kiara/rig/cuerpo.webp`} alt="" draggable={false} />
          <span className={`k-hb ${layer} will-change-transform`}>
            <span className={`k-head ${layer} will-change-transform`}>
              <img className={layer} src={`${base}kiara/rig/nuca.webp`} alt="" draggable={false} />
              <img className={`k-earF ${layer} will-change-transform`} src={`${base}kiara/rig/orejaDoblada.webp`} alt="" draggable={false} />
              <img className={`k-earU ${layer} will-change-transform`} src={`${base}kiara/rig/orejaArriba.webp`} alt="" draggable={false} />
              <img className={layer} src={`${base}kiara/rig/cabeza.webp`} alt="" draggable={false} />
              <svg className={layer} viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true">
                <defs>
                  <radialGradient id="kEye" cx="45%" cy="40%" r="65%">
                    <stop offset="0" stopColor="#5a3420" />
                    <stop offset="0.55" stopColor="#2c170c" />
                    <stop offset="1" stopColor="#1c0f08" />
                  </radialGradient>
                  {EYES.map((e, i) => (
                    <clipPath id={`kSock${i}`} key={i}>
                      <ellipse cx={e.cx} cy={e.cy} rx={e.rx + 0.4} ry={e.ry + 0.4} transform={`rotate(${e.a} ${e.cx} ${e.cy})`} />
                    </clipPath>
                  ))}
                </defs>
                {EYES.map((e, i) => (
                  <g key={i} clipPath={`url(#kSock${i})`}>
                    <g className="k-pupil">
                      <ellipse cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} transform={`rotate(${e.a} ${e.cx} ${e.cy})`} fill="url(#kEye)" />
                    </g>
                    <g className="k-shine">
                      <circle cx={e.cx + e.rx * 0.28} cy={e.cy - e.ry * 0.22} r={e.rx * 0.32} fill="#fff" opacity="0.95" />
                      <circle cx={e.cx - e.rx * 0.3} cy={e.cy + e.ry * 0.35} r={e.rx * 0.12} fill="#fff" opacity="0.55" />
                    </g>
                    <rect className="k-lid" x={e.cx - e.rx - 3} y={e.cy - e.ry - 1} width={e.rx * 2 + 6} height={e.ry * 2 + 2} fill={LID} stroke="#2a1a12" strokeWidth="0.9" />
                  </g>
                ))}
              </svg>
            </span>
          </span>
        </span>
        {imagePose && (
          <img
            className={`k-img pointer-events-none absolute bottom-[2.4%] left-1/2 max-w-none -translate-x-1/2 select-none ${k.act === 'trot' ? 'kia-trot' : ''}`}
            src={`${base}kiara/${imgPose}.webp`}
            alt=""
            draggable={false}
            style={{ height: h * (SCALE[imgPose] ?? 0.58) }}
          />
        )}
      </button>
      {onClick && (
        <button
          type="button"
          onClick={onClick}
          tabIndex={hint ? 0 : -1}
          aria-hidden={!hint}
          className={`kia-pill absolute z-10 min-h-11 rounded-full border border-line bg-card px-4 text-[15px] whitespace-nowrap text-ink shadow-[0_2px_10px_rgb(0_0_0/0.08)] transition-[opacity,transform] duration-300 ease-[var(--ease)] ${pill === 'left' ? 'right-[92%] bottom-[38%]' : 'top-[100%] left-1/2 mt-3 -translate-x-1/2'} ${hint ? '' : 'pointer-events-none translate-y-1 opacity-0'}`}
        >
          Hablar con Claude
        </button>
      )}
    </div>
  )
}
