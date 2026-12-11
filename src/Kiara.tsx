// Kiara: ocho poses de su hoja de personaje y un comportamiento tranquilo.
// Respira, ladea la cabeza de vez en cuando, trota al cambiar de pestaña, voltea cuando registras,
// se pone de frente al abrir Claude y de noche está echada. Nunca premia ni regaña.
import { useEffect, useState, useSyncExternalStore } from 'react'

export type Pose = 'sentada' | 'frente' | 'tresCuartos' | 'perfilDer' | 'perfilIzq' | 'echada' | 'espalda' | 'espaldaTres'
type Act = '' | 'tilt' | 'trot' | 'look'
type KState = { base: Pose; pose: Pose; act: Act; n: number }

const SCALE: Partial<Record<Pose, number>> = { echada: 0.74 }
let s: KState = { base: 'sentada', pose: 'sentada', act: '', n: 0 }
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
  trot(dir: number) {
    if (s.base === 'echada') return
    act(dir > 0 ? 'perfilDer' : 'perfilIzq', 'trot', 820)
  },
  look() {
    act(s.base === 'echada' ? 'echada' : 'tresCuartos', 'look', 1100)
  },
  face() {
    act('frente', 'look', 1500)
  },
  tilt() {
    if (s.base !== 'echada' && !s.act) act(s.base, 'tilt', 950)
  },
}

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
let idle: ReturnType<typeof setInterval> | undefined
export function useKiaraIdle(enabled: boolean) {
  useEffect(() => {
    clearInterval(idle)
    if (enabled && !reduced()) idle = setInterval(() => kiara.tilt(), 9000)
    return () => clearInterval(idle)
  }, [enabled])
}

const base = import.meta.env.BASE_URL
export function Kiara({ h = 96, onClick, label = 'Kiara. Abrir Claude', className = '' }: { h?: number; onClick?: () => void; label?: string; className?: string }) {
  const k = useSyncExternalStore(
    (l) => {
      ls.add(l)
      return () => ls.delete(l)
    },
    () => s,
  )
  // Reinicia la animación cuando cambia la acción
  const [key, setKey] = useState(0)
  useEffect(() => setKey((x) => x + 1), [k.n])
  const loop = k.base === 'echada' ? 'sleep' : 'breathe'
  return (
    <button type="button" className={`kia ${k.act || loop} ${className}`} onClick={onClick} aria-label={label} key={key}>
      <span className="sh" />
      <img src={`${base}kiara/${k.pose}.webp`} alt="" style={{ height: h * (SCALE[k.pose] ?? 1) }} draggable={false} />
    </button>
  )
}
