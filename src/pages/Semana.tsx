// La semana de un vistazo: pendientes por día y lo que ya registraste. En laptop son siete columnas.
import { Link, useSearchParams } from 'react-router-dom'
import { putItem, today, useData } from '../data'
import { addDays, dow, parse } from '../domain'
import { Kiara } from '../Kiara'
import { Palomita, Vaciar, Vistas } from '../tablero'
import { toast } from '../toast'
import { Brand, st } from '../ui'

export default function Semana({ onKiara }: { onKiara: () => void }) {
  const d = useData()
  const t = today()
  const [sp, setSp] = useSearchParams()
  const date = sp.get('d') || t
  const start = addDays(date, -dow(date))
  const ir = (n: number) => setSp({ d: addDays(date, n) }, { replace: true })
  const f = (x: string, o: Intl.DateTimeFormatOptions) => parse(x).toLocaleDateString('es-MX', o)
  return (
    <div className="space-y-3 px-5 pb-40 [&_.knot]:lg:-ml-1.5">
      <div className="flex items-end justify-between pt-3">
        <Brand />
        <Kiara h={64} onClick={onKiara} label="Kiara. Tócala; para hablar con Claude usa el botón que aparece" />
      </div>
      <div className="flex items-center justify-between">
        <h1 {...st(0)} className="st font-display text-[30px] leading-tight tracking-[-0.02em]">
          {f(start, { day: 'numeric' })} al {f(addDays(start, 6), { day: 'numeric', month: 'long' })}
        </h1>
        <div className="flex">
          <button aria-label="Semana anterior" className="size-11 text-[24px]" onClick={() => ir(-7)}>
            ‹
          </button>
          <button aria-label="Semana siguiente" className="size-11 text-[24px]" onClick={() => ir(7)}>
            ›
          </button>
        </div>
      </div>
      <div className="lg:max-w-sm">
        <Vistas now="semana" date={date} />
      </div>
      <Vaciar date={t} d={d} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-7 lg:gap-2">
        {[...Array(7)].map((_, i) => {
          const x = addDays(start, i)
          const items = d.items.filter((y) => y.data.date === x).sort((a, b) => Number(!!b.data.top) - Number(!!a.data.top) || (a.data.time ?? '').localeCompare(b.data.time ?? ''))
          const hechos = [...new Set(d.events.filter((e) => e.date === x).map((e) => e.habit))].map((id) => d.habits[id]).filter(Boolean)
          return (
            <section key={x} {...st(Math.min(i, 6))} className={`st rounded-2xl border p-3 lg:min-h-64 ${x === t ? 'border-accent bg-card' : 'border-line bg-card'}`}>
              <Link to={`/dia${x === t ? '' : `?d=${x}`}`} className="flex min-h-9 items-baseline justify-between">
                <span className={`font-display text-[18px] first-letter:uppercase ${x === t ? 'text-accent' : ''}`}>
                  {f(x, { weekday: 'short' })} {f(x, { day: 'numeric' })}
                </span>
                {x === t && <span className="text-[13px] text-accent">Hoy</span>}
              </Link>
              {!!hechos.length && (
                <div className="mb-1 flex flex-wrap gap-1" role="img" aria-label={`Registraste: ${hechos.map((h) => h.name).join(', ')}`}>
                  {hechos.map((h) => (
                    <i key={h.name} title={h.name} className="size-2.5 rounded-full" style={{ background: h.color }} />
                  ))}
                </div>
              )}
              {items.map(({ id, data }) => (
                <div key={id} className="flex items-center gap-1 border-t border-line lg:grid lg:grid-cols-[40px_minmax(0,1fr)] lg:gap-0">
                  <Palomita on={!!data.done} label={`${data.title}: ${data.done ? 'hecho' : 'marcar como hecho'}`} onClick={() => putItem(id, { ...data, done: !data.done })} />
                  <span className={`min-w-0 flex-1 py-1 text-[15px] leading-snug ${data.done ? 'text-mute line-through' : ''}`}>
                    {data.title}
                    {(data.time || data.top) && <span className="block text-[13px] text-mute">{[data.time, data.top && 'De las 3'].filter(Boolean).join(', ')}</span>}
                  </span>
                  {!data.done && (
                    <button
                      className="min-h-11 px-1.5 text-[13px] text-accent lg:col-start-2 lg:min-h-8 lg:px-0 lg:pb-1 lg:text-left"
                      aria-label={`Pasar ${data.title} al día siguiente`}
                      onClick={() => {
                        const to = addDays(x < t ? t : x, x < t ? 0 : 1)
                        putItem(id, { ...data, date: to })
                        toast(`Pasó al ${f(to, { weekday: 'long' })}`, () => putItem(id, data))
                      }}
                    >
                      {x < t ? 'A hoy' : 'Pasar ›'}
                    </button>
                  )}
                </div>
              ))}
              {!items.length && <p className="text-[14px] text-mute">Sin pendientes</p>}
            </section>
          )
        })}
      </div>
    </div>
  )
}
