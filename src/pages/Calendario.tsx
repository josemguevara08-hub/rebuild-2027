import { Link, useSearchParams } from 'react-router-dom'
import { today, useData } from '../data'
import { dow, iso, parse } from '../domain'
import { captured, metOn, ml, status, type Status } from '../metrics'
import { Brand, Dot, st } from '../ui'
import { L } from './MiDia'

const DOW = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const LABEL: Record<Status, string> = {
  cumplido: 'Cumplido',
  parcial: 'Parcial',
  omitido: 'No registrado',
  sin_registro: 'Sin registro',
  descanso: 'Descanso programado',
  no_programado: 'No programado',
  pendiente: 'Pendiente',
}

export default function Calendario() {
  const d = useData()
  const t = today()
  const [sp, setSp] = useSearchParams()
  const month = sp.get('m') || t.slice(0, 7)
  const sel = sp.get('d') || (t.startsWith(month) ? t : `${month}-01`)
  const first = parse(`${month}-01`)
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const dates = [...Array(days)].map((_, i) => iso(new Date(first.getFullYear(), first.getMonth(), i + 1)))
  const shift = (n: number) => {
    const m = new Date(first.getFullYear(), first.getMonth() + n, 1)
    setSp({ m: iso(m).slice(0, 7) })
  }
  const title = first.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
  const selDate = parse(sel).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
  const ordered = Object.entries(d.habits).sort(([, a], [, b]) => Number(b.plan) - Number(a.plan) || a.order - b.order)

  return (
    <div className="space-y-3 px-5 pb-36">
      <div className="flex items-center justify-between">
        <Link to={`/dia?d=${sel}`} className="flex min-h-11 items-center text-ink2">
          ‹ Mi día
        </Link>
        <Brand />
      </div>
      <div {...st(0)} className="st flex items-center justify-between">
        <h1 className="font-display text-[32px] leading-tight tracking-[-0.02em] first-letter:uppercase">{title}</h1>
        <div className="flex">
          <button onClick={() => shift(-1)} aria-label="Mes anterior" className="size-11 text-[22px] text-ink2">
            ‹
          </button>
          <button onClick={() => shift(1)} aria-label="Mes siguiente" className="size-11 text-[22px] text-ink2">
            ›
          </button>
        </div>
      </div>
      <p {...st(1)} className="st text-ink2">
        Un punto es una meta cumplida. Toca un día para ver las 14
      </p>
      <div {...st(2)} className="st grid grid-cols-7 gap-1">
        {DOW.map((x) => (
          <span key={x} className="text-center text-[13px] text-mute">
            {x}
          </span>
        ))}
        {[...Array(dow(dates[0]))].map((_, i) => (
          <span key={`e${i}`} />
        ))}
        {dates.map((x) => {
          const future = x > t
          const cap = captured(d.events, x)
          const met = cap ? metOn(d, x, t) : []
          const lab = future ? `${parse(x).getDate()}, futuro` : `${parse(x).getDate()}: ${cap ? `${met.length} metas cumplidas${met.length ? ', ' + met.map((h) => d.habits[h].name).join(', ') : ''}` : 'sin registro'}`
          return (
            <button
              key={x}
              disabled={future}
              aria-label={lab}
              aria-current={x === sel ? 'date' : undefined}
              onClick={() => setSp({ m: month, d: x })}
              className={`flex min-h-14 flex-col items-center gap-1 rounded-xl border bg-card px-0.5 py-1 text-[14px] transition-colors disabled:opacity-35 ${x === sel ? 'border-ink' : 'border-line'}`}
            >
              {parse(x).getDate()}
              {!future && (
                <span className="flex flex-wrap items-center justify-center gap-0.5">
                  {cap ? (
                    <>
                      {met.slice(0, 4).map((h) => (
                        <Dot key={h} color={d.habits[h].color} size={6} />
                      ))}
                      {met.length > 4 && <span className="text-[11px] text-mute">+{met.length - 4}</span>}
                    </>
                  ) : (
                    <span className="text-[11px] text-mute">sin reg.</span>
                  )}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <section {...st(3)} className="st sheet p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[19px] first-letter:uppercase">{selDate}</h2>
          <Link to={`/dia?d=${sel}`} className="min-h-11 text-[15px] text-accent underline underline-offset-4">
            Abrir este día
          </Link>
        </div>
        <ul className="mt-2">
          {ordered.map(([id, h]) => {
            const s = status(d, id, sel, t)
            const extra = id === 'agua' && s === 'parcial' && ml(d.events, sel) ? `, ${L(ml(d.events, sel))}` : ''
            const minima = id === 'ejercicio' && d.events.find((e) => e.habit === id && e.date === sel)?.value === 'minima' ? ', versión mínima' : ''
            return (
              <li key={id} className="grid min-h-10 grid-cols-[16px_minmax(0,1fr)_auto] items-center gap-2 border-b border-line text-[15px] last:border-0">
                <Dot color={h.color} />
                <span>{h.name}</span>
                <span className={s === 'cumplido' ? 'text-accent' : 'text-mute'}>
                  {LABEL[s]}
                  {extra}
                  {minima}
                </span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
