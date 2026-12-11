import { Link, useSearchParams } from 'react-router-dom'
import { useState, type CSSProperties } from 'react'
import { addTake, putItem, removeEvent, today, useData } from '../data'
import { addDays, dow, parse } from '../domain'
import { ml, planProgress } from '../metrics'
import { kiara } from '../Kiara'
import { entriesFor, part, Row } from '../timeline'
import { toast } from '../toast'
import { usePrefs } from '../App'
import { Brand, Dot, Icon, st } from '../ui'

export const L = (n: number) => `${Number((n / 1000).toFixed(2))} L`
const DOW = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export default function MiDia() {
  const d = useData()
  const [prefs] = usePrefs()
  const t = today()
  const [sp, setSp] = useSearchParams()
  const date = sp.get('d') || t
  const isToday = date === t
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('09:00')

  const start = addDays(date, -dow(date))
  const week = [...Array(7)].map((_, i) => addDays(start, i))
  const prog = planProgress(d, date)
  const water = ml(d.events, date)
  const entries = entriesFor(d, date, isToday)
  const now = new Date()
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const nowIndex = isToday ? entries.findIndex((e) => e.time > hhmm) : -1
  const title_ = parse(date).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })

  const take = (amount: number) => {
    const id = addTake(amount, date, 'Mi día')
    kiara.look()
    toast(`Agua +${amount} ml`, () => removeEvent(id))
  }

  return (
    <div className="pb-36">
      <section className="rounded-b-3xl bg-band px-5 pb-5 text-[var(--band-ink)]">
        <Brand />
        <p {...st(0)} className="st text-[15px] text-[var(--band-mute)] first-letter:uppercase">
          {title_}
        </p>
        <h1 {...st(1)} className="st font-display text-[34px] leading-[1.08] tracking-[-0.02em]">
          {isToday ? 'Hoy' : date < t ? 'Completar el día' : 'Planear el día'}
        </h1>
        <div {...st(2)} className="st mt-4 grid grid-cols-7 gap-1">
          {week.map((x) => (
            <button
              key={x}
              onClick={() => setSp(x === t ? {} : { d: x })}
              aria-current={x === date ? 'date' : undefined}
              className={`grid gap-0.5 rounded-xl py-2 text-[13px] transition-colors ${x === date ? 'bg-[var(--band-ink)] text-band' : 'bg-white/10'}`}
            >
              {DOW[dow(x)]}
              <b className="font-display text-[20px] font-normal">{parse(x).getDate()}</b>
            </button>
          ))}
        </div>
        <div {...st(3)} className="st mt-4 flex items-end justify-between gap-3">
          <div>
            <div className="font-medium">Tu plan</div>
            <div className="text-[14px] text-[var(--band-mute)]">
              {Object.values(d.habits)
                .filter((h) => h.plan)
                .map((h) => h.name)
                .join(', ')}
            </div>
          </div>
          <div className="font-display text-[34px] leading-none whitespace-nowrap">
            {prog.done}
            <span className="text-[17px] text-[var(--band-mute)]"> de {prog.total}</span>
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded bg-white/15">
          <i className="grow block h-full rounded bg-[var(--band-ink)]" style={{ width: `${prog.total ? (prog.done / prog.total) * 100 : 0}%` }} />
        </div>
      </section>

      <div className="space-y-3 px-5 pt-3">
        <section {...st(4)} className="st sheet p-4">
          <div className="flex items-center justify-between gap-3">
            <Link to="/habitos/agua" className="min-w-0">
              <span className="flex items-center gap-2 font-medium">
                <Dot color={d.habits.agua.color} />
                Agua
              </span>
              <span className="text-[14px] text-mute">{L(water)} de 3.5 L</span>
            </Link>
            <button onClick={() => take(prefs.bottle)} className="min-h-11 rounded-xl bg-accent px-4 font-medium text-[var(--on-accent)] transition-transform active:scale-95">
              +{prefs.bottle} ml
            </button>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded bg-soft">
            <i className="grow block h-full rounded" style={{ width: `${Math.min(100, (water / 3500) * 100)}%`, background: d.habits.agua.color }} />
          </div>
        </section>

        <div {...st(5)} className="st flex justify-end">
          <Link to={`/dia/mes?m=${date.slice(0, 7)}&d=${date}`} className="flex min-h-11 items-center gap-1.5 text-ink2">
            <Icon name="cal" className="size-[18px]" />
            Ver el mes
          </Link>
        </div>

        <div {...st(6)} className="st thread">
          {entries.map((e, i) => {
            const head = i === 0 || part(entries[i - 1].time) !== part(e.time)
            return (
              <div key={`${e.kind}-${e.time}-${i}`}>
                {head && <p className="pt-4 pb-1 pl-[calc(3.6em+52px)] text-[14px] font-medium text-mute">{part(e.time)}</p>}
                {i === nowIndex && (
                  <div className="relative my-1 h-0" aria-label="Ahora">
                    <span className="absolute -top-2.5 left-0 w-[3.6em] pr-1 text-right text-[12px] font-medium text-rose">Ahora</span>
                    <span className="absolute top-0 right-0 left-[calc(3.6em+10px)] border-t-[1.5px] border-rose" />
                  </div>
                )}
                <Row e={e} d={d} date={date} today={t} />
              </div>
            )
          })}
        </div>

        {adding ? (
          <form
            className="sheet st grid grid-cols-[6.5em_minmax(0,1fr)] gap-2 p-3"
            style={{ '--i': 0 } as CSSProperties}
            onSubmit={(e) => {
              e.preventDefault()
              if (!title.trim()) return
              putItem(crypto.randomUUID(), { date, time, title: title.trim() })
              setTitle('')
              setAdding(false)
            }}
          >
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Hora" className="field" />
            <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Junta, pendiente…" aria-label="Pendiente" className="field" />
            <button type="button" onClick={() => setAdding(false)} className="min-h-11 text-ink2">
              Cancelar
            </button>
            <button type="submit" className="min-h-11 rounded-xl bg-accent font-medium text-[var(--on-accent)]">
              Agregar
            </button>
          </form>
        ) : (
          <button onClick={() => setAdding(true)} className="min-h-11 w-full rounded-xl border border-dashed border-line text-ink2">
            Agregar pendiente
          </button>
        )}
      </div>
    </div>
  )
}
