import { Link, useSearchParams } from 'react-router-dom'
import { SKIN, skinDone, today, useData, type AppData, type Half } from '../data'
import { read } from '../store'
import { Tarjeta } from '../habitos/tarjeta'
import { DeAntes, LasTres, Suenito, Vaciar, Vistas } from '../tablero'
import { addDays, dow, parse } from '../domain'
import { planProgress } from '../metrics'
import { entriesFor, part, Row } from '../timeline'
import { Kiara } from '../Kiara'
import { Brand, st } from '../ui'

export const L = (n: number) => `${Number((n / 1000).toFixed(2))} L`
const DOW = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

const mitadLista = (d: AppData, date: string, k: Half) => {
  const c = { ...SKIN, ...read<typeof SKIN>('card', 'skincare') }[k]
  const got = skinDone(d.events.find((e) => e.habit === 'skincare' && e.date === date), k, c)
  return c.every((x) => got.includes(x))
}

export default function MiDia({ onKiara }: { onKiara: () => void }) {
  const d = useData()
  const t = today()
  const [sp, setSp] = useSearchParams()
  const date = sp.get('d') || t
  const isToday = date === t

  const start = addDays(date, -dow(date))
  const week = [...Array(7)].map((_, i) => addDays(start, i))
  const prog = planProgress(d, date)
  const entries = entriesFor(d, date, isToday).filter((e) => !(e.kind === 'item' && e.top)) // las 3 tienen su lugar
  const now = new Date()
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const nowIndex = isToday ? entries.findIndex((e) => e.time > hhmm) : -1
  // Lo que toca: agua siempre, y los hábitos del día sin registrar, primero los de esta hora
  const faltan = entries.flatMap((e) => (e.kind === 'habit' && !(isToday && e.half === 'pm' && now.getHours() < 15) && !(e.half ? mitadLista(d, date, e.half) : d.events.some((x) => x.habit === e.habit && x.date === date && (e.habit !== 'comer' || x.detail?.honestidad))) ? [e] : []))
  const corte = `${String(Math.min(23, now.getHours() + 1)).padStart(2, '0')}:59`
  const orden = isToday ? [...faltan.filter((e) => e.time <= corte).reverse(), ...faltan.filter((e) => e.time > corte)] : faltan
  const toca = ['agua', ...new Set(orden.map((e) => e.habit))].slice(0, 4)
  const title_ = parse(date).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="pb-36">
      <section className="rounded-b-3xl bg-band px-5 pb-5 text-[var(--band-ink)] lg:mx-5 lg:mt-3 lg:rounded-3xl lg:px-7">
        <Brand />
        <div className="flex items-end justify-between">
          <div>
        <p {...st(0)} className="st text-[15px] text-[var(--band-mute)] first-letter:uppercase">
          {title_}
        </p>
        <h1 {...st(1)} className="st font-display text-[34px] leading-[1.08] tracking-[-0.02em]">
          {isToday ? 'Hoy' : date < t ? 'Completar el día' : 'Planear el día'}
        </h1>
          </div>
          <Kiara h={76} onClick={onKiara} label="Kiara. Tócala; para hablar con Claude usa el botón que aparece" />
        </div>
        <div className="lg:mt-4 lg:grid lg:grid-cols-[1.4fr_1fr_.9fr] lg:items-end lg:gap-8">
        <div {...st(2)} className="st mt-4 grid grid-cols-7 gap-1 lg:mt-0">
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
        <div {...st(3)} className="st mt-4 flex items-center justify-between gap-3 lg:mt-0">
          <div>
            <div className="font-medium">Tu plan</div>
            <div className="text-[14px] text-[var(--band-mute)]">
              {Object.values(d.habits)
                .filter((h) => h.plan)
                .map((h) => h.name)
                .join(', ')}
            </div>
          </div>
          <div className="relative grid size-[72px] shrink-0 place-items-center" role="img" aria-label={`${prog.done} de ${prog.total} de tu plan`}>
            <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90" aria-hidden="true">
              <circle cx="36" cy="36" r="31" fill="none" stroke="rgb(255 255 255 / .16)" strokeWidth="6" />
              <circle cx="36" cy="36" r="31" fill="none" stroke="var(--rose)" strokeWidth="6" strokeLinecap="round" pathLength={100} strokeDasharray={`${prog.total ? (prog.done / prog.total) * 100 : 0} 200`} style={{ transition: 'stroke-dasharray .8s var(--ease)', opacity: prog.done ? 1 : 0 }} />
            </svg>
            <span className="font-display text-[22px] leading-none">
              {prog.done}
              <span className="text-[15px] text-[var(--band-mute)]">/{prog.total}</span>
            </span>
          </div>
        </div>
        <div className="hidden lg:block">
          <Vistas now="dia" date={date} />
        </div>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 px-5 pt-3 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-4">
        {/* En celular cada pieza toma su lugar en la fila; en laptop forman la columna izquierda */}
        <div className="contents lg:block lg:space-y-3">
          <div className="order-1 lg:hidden">
            <Vistas now="dia" date={date} />
          </div>
          <div className="order-1">
            <Vaciar date={date} d={d} />
          </div>
          <div className="order-3 space-y-3">
            {isToday && <DeAntes d={d} />}
            <LasTres d={d} date={date} />
            {date <= t && <Suenito date={date} />}
          </div>
        </div>
        {date <= t && (
          <section {...st(5)} className="st order-2 lg:order-3" aria-label={isToday ? 'Ahora toca' : 'Registrar'}>
            <h2 className="mb-2 font-medium">{isToday ? 'Ahora toca' : 'Lo que faltó registrar'}</h2>
            <div className="grid grid-flow-dense grid-cols-2 gap-3">
              {toca.map((id, i) => (
                <Tarjeta key={id} id={id} d={d} date={date} i={i} />
              ))}
            </div>
            <Link to="/habitos" className="mt-1 flex min-h-11 items-center text-accent underline underline-offset-4">
              Ver los 14
            </Link>
          </section>
        )}
        <section className={`order-4 lg:order-2 ${date <= t ? '' : 'lg:col-span-2'}`}>
          <h2 className="font-medium">{isToday ? 'Tu día' : 'Ese día'}</h2>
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
        </section>
      </div>
    </div>
  )
}
