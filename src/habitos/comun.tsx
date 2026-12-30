// Lo que comparten los 14 hábitos: propiedades, temporizador que sobrevive a salir de la pantalla, sonido y piezas de interfaz.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { AppData, Note } from '../data'
import type { Ev, HabitDef } from '../domain'
import { read, useDoc, useRows } from '../store'

export type P = {
  id: string
  h: HabitDef
  d: AppData
  date: string
  isToday: boolean
  /** Cómo nombrar el día: «hoy» o «lunes 14». */
  day: string
  ev?: Ev
  /** Registra (o borra con null) el día, con aviso y deshacer. */
  set: (v: string | number | null, detail?: Record<string, unknown>) => void
}

/** Lo que se queda guardado del hábito entre días: el libro, la canción, la próxima cita. */
export const useCard = <T extends object>(habit: string, def: T) => {
  const [c, set] = useDoc<T>('card', habit)
  return [{ ...def, ...c } as T, set] as const
}
export const useNotes = (habit: string, tag?: string) =>
  useRows<Note>('note')
    .filter((n) => n.data.habit === habit && (!tag || n.data.tag === tag))
    .sort((a, b) => b.data.at.localeCompare(a.data.at))

export const color = (c: string) => ({ '--h': c }) as CSSProperties
export const fecha = (x: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => new Date(x.length > 10 ? x : x + 'T12:00').toLocaleDateString('es-MX', o)
export const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

// ── Temporizador: guarda la hora de fin, así sigue contando aunque cierres la pantalla ──
/** Lectura: `pausa` congela el reloj, `cierra` espera tus páginas, `meta` suena y deja seguir. */
export type T = { end?: number; start?: number; dur: number; pausa?: number; cierra?: boolean; meta?: number; sono?: boolean; rapido?: boolean; borrador?: { desde?: number; paginas?: number; seg?: number; texto?: string; claro?: 0 | 1 | 2 } }
const tk = (k: string) => `rebuild.timer.${k}`
export const loadT = (k: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(tk(k)) ?? 'null')
  } catch {
    return null
  }
}
export const saveT = (k: string, t: T | null) => {
  try {
    if (t) localStorage.setItem(tk(k), JSON.stringify(t))
    else localStorage.removeItem(tk(k))
  } catch {
    /* sin almacenamiento: el temporizador vive solo en esta pantalla */
  }
}
/** Arranca un temporizador desde otra pantalla; la del hábito lo retoma al abrir. */
export function arranca(key: string, dur: number) {
  audio()
  // La lectura corre hacia arriba y nunca pisa una sesión abierta
  if (key === 'leer') return void (loadT(key) || saveT(key, { start: Date.now(), dur: 0, ...(dur ? { meta: dur } : {}) }))
  saveT(key, dur ? { end: Date.now() + dur * 1000, dur } : { start: Date.now(), dur: 0 })
}
/** Temporizadores que siguen corriendo o que acaban de terminar sin que estuvieras en su pantalla. */
export const TIMERS: Record<string, [habit: string, name: string]> = { respirar: ['meditar', 'Respirando'], leer: ['libros', 'Leyendo'], caminata: ['ejercicio', 'Caminando'], gym: ['ejercicio', 'Entrenando'], ola: ['decision', 'La ola'], ukelele: ['ukelele', 'Practicando'], 'con-ella': ['camila', 'Sin el cel'] }
export const corriendo = () =>
  Object.entries(TIMERS).flatMap(([k, [habit, name]]) => {
    const t = loadT(k)
    if (t?.start && (t.cierra || t.pausa)) return [{ habit, name: t.cierra ? name : 'Lectura en pausa', listo: !!t.cierra, s: (t.pausa! - t.start) / 1000 }]
    if (!t || (t.end && Date.now() - t.end > 3 * 36e5)) return []
    return [{ habit, name, listo: !!t.end && Date.now() >= t.end, s: t.end ? Math.max(0, (t.end - Date.now()) / 1000) : (Date.now() - t.start!) / 1000 }]
  })
/** dur > 0 cuenta hacia atrás y llama a onDone; dur = 0 cuenta hacia arriba. */
export function useTimer(key: string, onDone?: (dur: number) => void, silent = false) {
  const [t, setT] = useState<T | null>(() => loadT(key))
  const [now, setNow] = useState(Date.now)
  const cb = useRef(onDone)
  cb.current = onDone
  useEffect(() => {
    if (!t) return
    let lock: { release(): Promise<void> } | undefined
    let off = false
    // Pantalla encendida mientras corre, si el teléfono lo permite
    ;(navigator as Navigator & { wakeLock?: { request(k: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock
      ?.request('screen')
      .then((l) => (off ? void l.release() : (lock = l)))
      .catch(() => {})
    const tick = () => {
      const n = Date.now()
      setNow(n)
      if (t.end && n >= t.end) {
        saveT(key, null)
        setT(null)
        if (!silent) campana()
        // Si terminó hace horas, ya no se registra: podría caer en el día equivocado
        if (n - t.end < 3 * 36e5) cb.current?.(t.dur)
      }
    }
    tick()
    const i = setInterval(tick, 250)
    return () => {
      off = true
      clearInterval(i)
      void lock?.release().catch(() => {})
    }
  }, [t, key, silent])
  const start = (dur: number) => {
    audio()
    if (dur) window.scrollTo({ top: 0 }) // el temporizador vive arriba
    const n: T = dur ? { end: Date.now() + dur * 1000, dur } : { start: Date.now(), dur: 0 }
    saveT(key, n)
    setNow(Date.now())
    setT(n)
  }
  const stop = () => {
    saveT(key, null)
    setT(null)
  }
  const left = t?.end ? Math.max(0, (t.end - now) / 1000) : 0
  const passed = t ? (t.start ? Math.max(0, (now - t.start) / 1000) : t.dur - left) : 0
  return { on: !!t, dur: t?.dur ?? 0, left, passed, start, stop }
}

// ── Sonido ──
let ac: AudioContext | undefined
/** Debe llamarse desde un toque: el iPhone solo suena después de una acción tuya. */
export function audio() {
  try {
    ac ??= new AudioContext()
    if (ac.state !== 'running') void ac.resume()
    return ac
  } catch {
    return undefined
  }
}
export function tono(f: number, at = 0, dur = 1.6, vol = 0.25, type: OscillatorType = 'triangle') {
  const c = audio()
  if (!c) return
  const t = Math.max(c.currentTime, at || c.currentTime)
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.value = f
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}
/** Sonido corto al cumplir. Se apaga en Ajustes. */
export function logro(suave = false) {
  if (read<{ sonido?: boolean }>('settings', 'prefs')?.sonido === false) return
  if (suave) return tono(523.25, 0, 0.9, 0.1, 'sine')
  const t = (audio()?.currentTime ?? 0) + 0.02
  ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tono(f, t + i * 0.085, i === 3 ? 0.9 : 0.3, 0.14))
  navigator.vibrate?.(30)
}
export const campana = () => {
  tono(528, 0, 2.4, 0.2, 'sine')
  tono(792, 0, 1.8, 0.08, 'sine')
  navigator.vibrate?.(200)
}

// ── Piezas ──
/** Botón principal, con el color del hábito. */
export const Big = ({ children, onClick, disabled, quiet, className = '' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; quiet?: boolean; className?: string }) => (
  <button type="button" onClick={onClick} disabled={disabled} className={`${quiet ? 'h-quiet' : 'h-big'} ${className}`}>
    {children}
  </button>
)
export const Pick = ({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: ReactNode; label?: string }) => (
  <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className="h-pick">
    {children}
  </button>
)
export function Panel({ title, side, children }: { title?: string; side?: ReactNode; children: ReactNode }) {
  return (
    <section className="sheet p-4">
      {(title || side) && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[19px] leading-snug">{title}</h2>
          {side && <span className="shrink-0 text-[14px] text-mute">{side}</span>}
        </div>
      )}
      {children}
    </section>
  )
}
export const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="h-quiet inline-flex items-center justify-center">
    {children}
  </a>
)
/** Campo de una línea que se guarda con Enter o con el botón. */
export function Add({ placeholder, onAdd, label, cta = 'Guardar' }: { placeholder: string; onAdd: (t: string) => void; label: string; cta?: string }) {
  const [v, setV] = useState('')
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!v.trim()) return
        onAdd(v.trim())
        setV('')
      }}
    >
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} aria-label={label} className="field h-12 min-w-0 flex-1" />
      <button type="submit" disabled={!v.trim()} className="h-big !w-auto shrink-0 px-4 disabled:opacity-40">
        {cta}
      </button>
    </form>
  )
}
/** Texto que se guarda solo al salir del campo. */
export function Txt({ label, value = '', onSave, rows = 1, placeholder }: { label: string; value?: string; onSave: (v: string) => void; rows?: number; placeholder?: string }) {
  const [v, setV] = useState(value)
  const last = useRef(value)
  useEffect(() => {
    if (value !== last.current) {
      last.current = value
      setV(value)
    }
  }, [value])
  const save = () => {
    if (v !== last.current) {
      last.current = v
      onSave(v)
    }
  }
  return (
    <label className="block">
      <span className="text-[14px] text-mute">{label}</span>
      {rows > 1 ? (
        <textarea rows={rows} value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onBlur={save} className="field mt-1 resize-y" />
      ) : (
        <input value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onBlur={save} className="field mt-1 h-12" />
      )}
    </label>
  )
}
export const Quitar = ({ onClick, what }: { onClick: () => void; what: string }) => (
  <button type="button" onClick={onClick} aria-label={`Quitar ${what}`} className="grid size-11 shrink-0 place-items-center text-[20px] text-mute">
    ×
  </button>
)
/** Anillo de avance de un temporizador. */
export function Ring({ v, size = 208, children }: { v: number; size?: number; children?: ReactNode }) {
  const r = 46
  const c = 2 * Math.PI * r
  return (
    <div className="relative mx-auto grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--h-line)" strokeWidth="3" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--h-fill)" strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, v)))} style={{ transition: 'stroke-dashoffset .3s linear' }} />
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  )
}
export const pickOne = <X,>(a: X[], not?: X): X | undefined => {
  const b = a.length > 1 ? a.filter((x) => x !== not) : a
  return b[Math.floor(Math.random() * b.length)]
}
