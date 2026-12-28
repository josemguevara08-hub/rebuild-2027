import { useSearchParams } from 'react-router-dom'
import { today, useData } from '../data'
import { Ahora, SinMomento } from '../ahora'
import { Camino, Marcador } from '../camino'
import { DeAntes, LasTres, Suenito, Vaciar, Vistas } from '../tablero'
import { addDays, dow, parse } from '../domain'
import { captured } from '../metrics'
import { Kiara } from '../Kiara'
import { Brand, st } from '../ui'

export const L = (n: number) => `${Number((n / 1000).toFixed(2))} L`
const DOW = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export default function MiDia({ onKiara }: { onKiara: () => void }) {
  const d = useData()
  const t = today()
  const [sp, setSp] = useSearchParams()
  const date = sp.get('d') || t
  const isToday = date === t
  const start = addDays(date, -dow(date))
  const week = [...Array(7)].map((_, i) => addDays(start, i))
  const title_ = parse(date).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div className="pb-36">
      <div className="px-5">
        <div className="flex items-center justify-between gap-3">
          <Brand />
          <Marcador d={d} />
        </div>
        <div className="flex h-[78px] items-end justify-between">
          <div className="pb-2">
            <h1 {...st(0)} className="st font-display text-[36px] leading-none">
              {isToday ? 'Hoy' : date < t ? 'Completar el día' : 'Planear el día'}
            </h1>
            <p className="mt-1 text-ink2 first-letter:uppercase">{title_}</p>
          </div>
          <Kiara h={78} onClick={onKiara} label="Kiara. Tócala; para hablar con Claude usa el botón que aparece" />
        </div>
        <div className="mt-1 grid gap-3 lg:grid-cols-[1.6fr_1fr] lg:items-center">
          <div className="grid grid-cols-7 gap-1.5">
            {week.map((x) => {
              const algo = captured(d.events, x)
              return (
                <button
                  key={x}
                  onClick={() => setSp(x === t ? {} : { d: x })}
                  aria-current={x === date ? 'date' : undefined}
                  aria-label={`${parse(x).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric' })}${algo ? ', con registros' : ''}`}
                  className={`tab grid place-items-center py-1 text-[13px] ${x === date ? '!border-[var(--accent-edge)] bg-band text-[var(--band-ink)]' : algo ? '!border-sol-edge bg-sol text-[#2c3a4b]' : 'bg-card text-ink2'}`}
                >
                  {DOW[dow(x)]}
                  <b className="font-display text-[21px] leading-none">{parse(x).getDate()}</b>
                </button>
              )
            })}
          </div>
          <Vistas now="dia" date={date} />
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 px-5 pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,1fr)] lg:items-start">
        <div className="order-1 space-y-4 lg:order-3">
          {date <= t && (
            <div className="pb-2">
              <Ahora d={d} date={date} titulo={isToday ? 'Ahora' : 'Lo que faltó registrar'} />
            </div>
          )}
          {isToday && <SinMomento d={d} />}
        </div>
        <section className="order-2" aria-label={isToday ? 'El camino de hoy' : 'Ese día'}>
          <Camino d={d} date={date} onKiara={onKiara} />
        </section>
        <div className="order-3 space-y-4 lg:order-1">
          <Vaciar date={date} d={d} />
          {isToday && <DeAntes d={d} />}
          <LasTres d={d} date={date} />
          {date <= t && <Suenito date={date} />}
        </div>
      </div>
    </div>
  )
}
