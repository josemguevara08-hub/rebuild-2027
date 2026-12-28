// Piezas de Mi día: la caja donde cabe todo, las 3 de hoy, lo que quedó de antes y el sueño.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { putItem, removeItem, setSueno, today, type AppData, type Sueno } from './data'
import { addDays, parse, range, type Item } from './domain'
import { aplica, detalle } from './registro'
import { useDoc, useRows } from './store'
import { interpreta } from './vaciar'
import { kiara } from './Kiara'
import { toast } from './toast'
import { usePrefs } from './App'
import { Check } from './ui'
import { corriendo, reloj } from './habitos/comun'

const corta = (x: string) => parse(x).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })

/** Día, Semana y Mes: tres formas de ver lo mismo. */
export function Vistas({ now, date }: { now: 'dia' | 'semana' | 'mes'; date: string }) {
  const q = date === today() ? '' : `?d=${date}`
  const V = [
    ['dia', 'Día', `/dia${q}`],
    ['semana', 'Semana', `/dia/semana${q}`],
    ['mes', 'Mes', `/dia/mes?m=${date.slice(0, 7)}&d=${date}`],
  ] as const
  return (
    <div className="grid grid-cols-3 gap-1 rounded-full bg-soft p-1" role="group" aria-label="Vista">
      {V.map(([k, l, to]) => (
        <Link key={k} to={to} aria-current={k === now ? 'page' : undefined} className={`grid min-h-10 place-items-center rounded-full text-[15px] font-medium ${k === now ? 'bg-card text-accent' : 'text-ink2'}`}>
          {l}
        </Link>
      ))}
    </div>
  )
}

const EJEMPLOS = ['leí 10 páginas', 'me acabé una botella', 'dentista el viernes a las 3', 'dormí 7 horas', 'gracias por el café']

/** Escribes o dictas como lo dirías: lo que ya hiciste se registra y lo que falta se agenda. */
export function Vaciar({ date, d }: { date: string; d: AppData }) {
  const [prefs] = usePrefs()
  const [v, setV] = useState('')
  const [focus, setFocus] = useState(false)
  const box = useRef<HTMLTextAreaElement>(null)
  const list = interpreta(v, date, today())
  const cuando = (x: string) => (x === today() ? 'Hoy' : x === addDays(today(), 1) ? 'Mañana' : corta(x))
  return (
    <form
      className="sheet p-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!list.length) return
        const undo = list.map((x) => aplica(x, d, prefs.bottle)).reverse()
        const logs = list.filter((x) => x.log).length
        const pend = list.length - logs
        kiara.look()
        setV('')
        box.current?.blur()
        toast([logs && (logs === 1 ? '1 registrado' : `${logs} registrados`), pend && (pend === 1 ? '1 acomodado' : `${pend} acomodados`)].filter(Boolean).join(' y '), () => undo.forEach((f) => f()))
      }}
    >
      <label className="block">
        <span className="font-display text-[19px]">¿Qué traes en la cabeza?</span>
        <textarea
          ref={box}
          rows={v || focus ? 3 : 1}
          value={v}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onChange={(e) => setV(e.target.value)}
          placeholder="Escríbelo o díctalo como lo dirías"
          className="field mt-2 resize-none"
        />
      </label>
      {!v && (
        <div className="-mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
          {EJEMPLOS.map((x) => (
            <button
              key={x}
              type="button"
              onClick={() => {
                setV(x)
                box.current?.focus()
              }}
              className="min-h-10 shrink-0 rounded-full bg-soft px-3.5 text-[14px] text-ink2"
            >
              {x}
            </button>
          ))}
        </div>
      )}
      {!!list.length && (
        <>
          <ul className="mt-2" aria-live="polite">
            {list.map((x, i) => {
              const h = x.log && d.habits[x.log.habit]
              return (
                <li key={i} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
                  <i className="size-2.5 shrink-0 rounded-full" style={{ background: h ? h.color : x.log ? '#6b84ad' : x.time ? 'var(--accent)' : 'var(--mute)' }} />
                  <span className="min-w-0 flex-1">
                    <span className="block leading-snug">{x.title}</span>
                    <span className="block text-[14px] text-mute">{x.log ? `Se registra${x.date === today() ? '' : `, ${cuando(x.date).toLowerCase()}`}` : `${cuando(x.date)}${x.time ? `, ${x.time}` : ', sin hora'}`}</span>
                  </span>
                  {x.log && <span className="max-w-[45%] text-right text-[15px] font-medium">{detalle(x, prefs.bottle)}</span>}
                </li>
              )
            })}
          </ul>
          <button type="submit" className="mt-3 min-h-12 w-full rounded-xl bg-accent font-medium text-[var(--on-accent)]">
            {list.every((x) => x.log) ? 'Registrar' : list.some((x) => x.log) ? 'Registrar y acomodar' : 'Acomodar'}
          </button>
        </>
      )}
    </form>
  )
}

const marca = (id: string, it: Item, patch: Partial<Item>) => putItem(id, { ...it, ...patch })
export function Palomita({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" className="knot free shrink-0" data-on={on || undefined} aria-pressed={on} aria-label={label} onClick={onClick}>
      <span style={on ? { borderStyle: 'solid', borderColor: 'var(--accent)' } : { borderStyle: 'solid' }}>
        <Check />
      </span>
    </button>
  )
}

/** Las tres cosas que sí o sí. Más de tres ya es una lista, no una prioridad. */
export function LasTres({ d, date }: { d: AppData; date: string }) {
  const del = d.items.filter((x) => x.data.date === date)
  const top = del.filter((x) => x.data.top)
  const resto = del.filter((x) => !x.data.top && !x.data.done).slice(0, 5)
  const [v, setV] = useState('')
  const n = top.filter((x) => x.data.done).length
  return (
    <section className="sheet p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-[19px]">Las 3 {date === today() ? 'de hoy' : 'del día'}</h2>
        {!!top.length && <span className="text-[14px] text-mute">{n === top.length ? 'Todas' : `${n} de ${top.length}`}</span>}
      </div>
      <ul className="mt-1">
        {top.map(({ id, data }) => (
          <li key={id} className="flex min-h-[52px] items-center gap-1 border-b border-line last:border-0">
            <Palomita on={!!data.done} label={`${data.title}: ${data.done ? 'hecho' : 'marcar como hecho'}`} onClick={() => (marca(id, data, { done: !data.done }), !data.done && kiara.look())} />
            <span className={`flex-1 leading-snug ${data.done ? 'text-mute line-through' : ''}`}>{data.title}</span>
            <button className="grid size-11 place-items-center text-[20px] text-mute" aria-label={`Bajar ${data.title} de las 3`} onClick={() => marca(id, data, { top: false })}>
              ×
            </button>
          </li>
        ))}
      </ul>
      {top.length < 3 && (
        <>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!v.trim()) return
              putItem(crypto.randomUUID(), { date, title: v.trim(), top: true })
              setV('')
            }}
          >
            <input value={v} onChange={(e) => setV(e.target.value)} aria-label="Una de las 3" placeholder={['Lo más importante', 'La segunda', 'La tercera'][top.length]} className="field h-12 min-w-0 flex-1" />
            <button type="submit" className="min-h-12 shrink-0 rounded-xl border-2 border-line px-4 font-medium">
              Poner
            </button>
          </form>
          {!!resto.length && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {resto.map(({ id, data }) => (
                <button key={id} onClick={() => marca(id, data, { top: true })} className="min-h-10 rounded-full bg-soft px-3.5 text-left text-[14px]">
                  ↑ {data.title}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}

/** Lo que se quedó sin hacer en los últimos 14 días: se trae a hoy o se suelta. */
export function DeAntes({ d }: { d: AppData }) {
  const t = today()
  const old = d.items.filter((x) => !x.data.done && x.data.date < t && x.data.date >= addDays(t, -14)).sort((a, b) => b.data.date.localeCompare(a.data.date))
  if (!old.length) return null
  const traer = (xs: typeof old) => {
    xs.forEach(({ id, data }) => putItem(id, { date: t, title: data.title }))
    toast(xs.length === 1 ? 'Ya está en hoy' : `${xs.length} ya están en hoy`, () => xs.forEach(({ id, data }) => putItem(id, data)))
  }
  return (
    <section className="sheet p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-[19px]">Quedó de antes</h2>
        {old.length > 1 && (
          <button className="min-h-11 text-[15px] text-accent underline underline-offset-4" onClick={() => traer(old)}>
            Traer todo
          </button>
        )}
      </div>
      <ul>
        {old.slice(0, 6).map((x) => (
          <li key={x.id} className="flex items-center gap-2 border-b border-line py-1 last:border-0">
            <span className="min-w-0 flex-1 leading-snug">
              {x.data.title}
              <span className="block text-[14px] text-mute">{corta(x.data.date)}</span>
            </span>
            <button className="min-h-11 rounded-full bg-soft px-3.5 text-[14px] font-medium" onClick={() => traer([x])}>
              A hoy
            </button>
            <button
              className="min-h-11 px-2 text-[14px] text-mute"
              onClick={() => {
                removeItem(x.id)
                toast('Soltado', () => putItem(x.id, x.data))
              }}
            >
              Soltar
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Arrastras la luna hasta las horas que dormiste. */
export function Suenito({ date }: { date: string }) {
  const [doc] = useDoc<Sueno>('sueno', date)
  const saved = (doc as Partial<Sueno> | undefined)?.h
  const all = useRows<Sueno>('sueno')
  const [drag, setDrag] = useState<number>()
  const svg = useRef<SVGSVGElement>(null)
  const MAX = 12
  const h = drag ?? saved ?? 0
  const ang = Math.PI * (1 - h / MAX)
  const [cx, cy, r] = [150, 118, 92]
  const p = (a: number) => [cx + r * Math.cos(a), cy - r * Math.sin(a)]
  const [mx, my] = p(ang)
  const de = (e: React.PointerEvent) => {
    const b = svg.current!.getBoundingClientRect()
    const x = ((e.clientX - b.left) / b.width) * 300 - cx
    const y = cy - ((e.clientY - b.top) / b.height) * 140
    const a = Math.atan2(Math.max(0, y), x)
    return Math.round((1 - a / Math.PI) * MAX * 4) / 4
  }
  const save = (n: number) => {
    const v = Math.min(MAX, Math.max(0, n))
    if (v !== saved) setSueno(date, v)
  }
  const hh = Math.floor(h)
  const mm = Math.round((h - hh) * 60)
  const semana = range(addDays(date, -6), date)
  const ref = useRef(h)
  ref.current = h
  return (
    <section className="overflow-hidden rounded-2xl bg-[#1f2a44] px-4 pt-4 pb-3 text-[#eef0f6]">
      <h2 className="font-display text-[19px]">¿Cuánto dormiste?</h2>
      <svg
        ref={svg}
        viewBox="0 0 300 140"
        className="mx-auto w-full max-w-[340px] cursor-grab touch-none select-none"
        role="slider"
        tabIndex={0}
        aria-label="Horas de sueño de anoche"
        aria-valuemin={0}
        aria-valuemax={MAX}
        aria-valuenow={h}
        aria-valuetext={`${hh} horas ${mm} minutos`}
        onKeyDown={(e) => {
          const s = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.25 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -0.25 : 0
          if (s) {
            e.preventDefault()
            save(h + s)
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setDrag(de(e))
        }}
        onPointerMove={(e) => drag !== undefined && setDrag(de(e))}
        onPointerUp={() => {
          save(ref.current)
          setDrag(undefined)
        }}
        onPointerCancel={() => setDrag(undefined)}
      >
        {[
          [22, 20], [60, 44], [104, 12], [196, 10], [246, 30], [284, 62], [14, 74],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="1.4" fill="#cfd6ea" />
        ))}
        <path d={`M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#3b4868" strokeWidth="9" strokeLinecap="round" />
        {h > 0 && <path d={`M${cx - r} ${cy}A${r} ${r} 0 0 1 ${mx} ${my}`} fill="none" stroke="#a9b6de" strokeWidth="9" strokeLinecap="round" />}
        <circle cx={mx} cy={my} r="17" fill="#f3ecd8" stroke="#1f2a44" strokeWidth="3" />
        <g fill="#dccfae">
          <circle cx={mx - 5} cy={my - 4} r="3.6" />
          <circle cx={mx + 5} cy={my + 4} r="2.6" />
          <circle cx={mx + 4} cy={my - 7} r="1.8" />
        </g>
        <text x={cx} y={cy - 18} textAnchor="middle" fill="currentColor" fontFamily="Baloo 2, sans-serif" fontSize="32">
          {h ? `${hh} h${mm ? ` ${mm}` : ''}` : '¿?'}
        </text>
        <text x={cx} y={cy + 4} textAnchor="middle" fill="#a9b6de" fontSize="13">
          {saved === undefined && drag === undefined ? 'Arrastra la luna' : 'Anoche'}
        </text>
      </svg>
      <div className="mt-1 flex h-9 items-end gap-1.5" aria-hidden="true">
        {semana.map((x) => {
          const v = all.find((y) => y.id === x)?.data.h ?? 0
          return <i key={x} className="flex-1 rounded-sm" style={{ height: v ? `${(v / MAX) * 100}%` : 2, background: x === date ? '#f3ecd8' : '#56648c' }} />
        })}
      </div>
    </section>
  )
}

/** Si dejaste algo corriendo y cambiaste de pantalla, aquí sigue. */
export function Corriendo({ path }: { path: string }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const i = setInterval(() => tick((x) => x + 1), 1000)
    return () => clearInterval(i)
  }, [])
  const c = corriendo().find((x) => path !== `/habitos/${x.habit}`)
  if (!c || path.startsWith('/ayuda')) return null
  return (
    <Link to={`/habitos/${c.habit}`} className="fixed top-[calc(10px+env(safe-area-inset-top))] left-1/2 z-30 flex min-h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-medium whitespace-nowrap text-[var(--paper)]">
      {c.listo ? `${c.name}: terminó. Toca para registrar` : `${c.name}, ${reloj(c.s)}`}
    </Link>
  )
}
