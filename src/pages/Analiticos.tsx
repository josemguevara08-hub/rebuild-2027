import { useState } from 'react'
import { Link } from 'react-router-dom'
import { today, useData, type AppData } from '../data'
import { addDays, parse, range } from '../domain'
import { coverage, status, windowOf, type Status } from '../metrics'
import { SIN_PRESION } from '../metodo'
import { UnAjuste } from '../plan'
import { Brand, st } from '../ui'

const WINDOWS = [7, 14, 30] as const
const SAY: Record<Status, string> = {
  cumplido: 'cumplido',
  parcial: 'parcial',
  omitido: 'no registrado',
  sin_registro: 'sin registro',
  descanso: 'descanso',
  no_programado: 'no programado',
  pendiente: 'pendiente',
}

/** Qué tanto se sostuvo un hábito en los días que tocaba. Un parcial cuenta como medio. */
function rateOf(d: AppData, id: string, dates: string[], t: string) {
  const w = windowOf(d, id, dates, t)
  const base = w.programadas - w.pendientes
  if (base <= 0) return null
  const got = Math.min(base, w.cumplidas + w.parciales / 2)
  return { w, base, got, rate: got / base }
}

const short = (x: string) => parse(x).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })

export default function Analiticos() {
  const d = useData()
  const t = today()
  const [n, setN] = useState<(typeof WINDOWS)[number]>(14)
  const dates = range(addDays(t, -(n - 1)), t)
  const [sel, setSel] = useState<string | null>(null)
  const plan = Object.entries(d.habits)
    .filter(([, h]) => h.plan && h.status === 'activa')
    .sort(([, a], [, b]) => a.order - b.order)
  const cov = coverage(d.events, dates)
  const closed = dates.filter((x) => x < t)
  const rates = Object.entries(d.habits)
    .filter(([, h]) => h.status === 'activa')
    .map(([id, h]) => ({ id, h, r: rateOf(d, id, closed, t) }))
    .filter((x) => x.r)
    .sort((a, b) => a.r!.rate - b.r!.rate)
  const planRates = rates.filter((x) => x.h.plan && !SIN_PRESION.includes(x.id))
  const weakest = planRates[0]

  const cellCls: Record<Status, string> = {
    cumplido: 'bg-sol bar-in',
    parcial: 'bg-sol/40 bar-in',
    sin_registro: 'border border-dashed border-mute',
    omitido: 'border border-dashed border-mute',
    pendiente: 'border-2 border-line',
    descanso: 'k-rest',
    no_programado: 'k-rest',
  }
  const firstPlan = plan.length ? plan[0][1].order : 0

  return (
    <div className="space-y-3 px-5 pb-36">
      <Brand />
      <div {...st(0)} className="st flex items-end justify-between gap-3">
        <h1 className="font-display text-[32px] leading-tight ">Analíticos</h1>
        <div className="flex rounded-full border-2 border-line bg-card p-0.5" role="group" aria-label="Ventana de días">
          {WINDOWS.map((w) => (
            <button
              key={w}
              aria-pressed={n === w}
              onClick={() => {
                setN(w)
                setSel(null)
              }}
              className={`min-h-9 rounded-full px-3 text-[14px] transition-colors ${n === w ? 'bg-accent text-[var(--on-accent)]' : 'text-ink2'}`}
            >
              {w} d
            </button>
          ))}
        </div>
      </div>

      {cov === 0 ? (
        <section {...st(1)} className="st sheet p-5">
          <h2 className="font-display text-[21px] leading-snug">Todavía no hay registros en estos {n} días</h2>
          <p className="mt-2 text-ink2">Cuando marques algo en Mi día o en Hábitos, aquí vas a ver dónde se complica tu rutina. Nada de lo que ves aquí es inventado.</p>
          <Link to="/dia" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-[var(--on-accent)]">
            Ir a Mi día
          </Link>
        </section>
      ) : (
        <>
          <section {...st(1)} className="st">
            <p className="text-[14px] text-mute">Dónde ajustar</p>
            <h2 className="mt-1 font-display text-[23px] leading-snug">
              {!weakest
                ? 'Todavía no hay días cerrados de tu plan en esta ventana'
                : weakest.r!.rate < 1
                  ? `${weakest.h.name} es el que más se complica: ${fmt(weakest.r!.got)} de ${weakest.r!.base} días`
                  : 'Tu plan se sostuvo todos los días que tocaba'}
            </h2>
            <p className="mt-1 text-[14px] text-mute">{weakest ? 'Cuenta solo los días programados ya cerrados, sin hoy. Un parcial vale medio' : 'Tu programación empezó hace poco. Hoy cuenta cuando termine el día'}</p>
          </section>

          <UnAjuste d={d} />

          <section {...st(2)} className="st sheet p-4">
            <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-mute">
              <Legend kind="cumplido" /> <Legend kind="parcial" /> <Legend kind="sin_registro" /> <Legend kind="descanso" />
            </div>
            <div className="grid items-center gap-x-[3px] gap-y-1" style={{ gridTemplateColumns: `auto repeat(${n}, minmax(0, 1fr))` }} role="grid" aria-label={`Tu plan por día, últimos ${n} días`}>
              {plan.map(([id, h], r) => (
                <div key={id} role="row" className="contents">
                  <span className="pr-2 text-[12px] leading-none text-ink2">{h.name.replace('Mi d', 'D')}</span>
                  {dates.map((x, i) => {
                    const st = status(d, id, x, t)
                    return (
                      <button
                        key={x}
                        role="gridcell"
                        aria-label={`${h.name}, ${short(x)}: ${SAY[st]}`}
                        onClick={() => setSel(sel === x ? null : x)}
                        className={`relative flex h-5 items-center justify-center rounded-[4px] ${sel === x ? 'bg-soft' : ''}`}
                      >
                        <i className={`block h-3.5 w-full max-w-4 rounded-[3px] ${cellCls[st]}`} style={st === 'cumplido' || st === 'parcial' ? { animationDelay: `${i * 12 + (h.order - firstPlan) * 30}ms` } : undefined} />
                      </button>
                    )
                  })}
                </div>
              ))}
              <span />
              {dates.map((x, i) => (
                <span key={x} className={`text-center text-[10px] leading-none tabular-nums ${sel === x ? 'text-ink' : 'text-mute'}`}>
                  {i === n - 1 ? 'hoy' : i === 0 || x === sel || (n <= 14 && i % 7 === 0) ? parse(x).getDate() : ''}
                </span>
              ))}
            </div>
            {sel ? (
              <div className="mt-3 border-t border-line pt-3">
                <div className="flex items-baseline justify-between">
                  <p className="font-display text-[17px] first-letter:uppercase">{parse(sel).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
                  <Link to={`/dia/mes?m=${sel.slice(0, 7)}&d=${sel}`} className="min-h-11 text-[14px] text-accent underline underline-offset-4">
                    Ver el día completo
                  </Link>
                </div>
                <ul className="text-[15px]">
                  {plan.map(([id, h]) => (
                    <li key={id} className="flex min-h-9 items-center justify-between">
                      <span>{h.name}</span>
                      <span className="text-mute">{SAY[status(d, id, sel, t)]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-3 text-[13px] text-mute">Toca un día para ver el detalle</p>
            )}
          </section>

          <section {...st(3)} className="st sheet p-4">
            <h2 className="font-display text-[19px]">Hábito por hábito</h2>
            <p className="text-[13px] text-mute">Del que más se complica al que mejor se sostiene</p>
            {!rates.length && <p className="mt-2 text-ink2">Aparece en cuanto cierre tu primer día con registros</p>}
            <ul className="mt-3 space-y-3">
              {rates.map(({ id, h, r }) => (
                <li key={id}>
                  <Link to={`/habitos/${id}`} className="block">
                    <span className="flex items-baseline justify-between text-[15px]">
                      <span>
                        {h.name}
                        {h.plan && <span className="text-mute"> (tu plan)</span>}
                      </span>
                      <span className="tabular-nums text-ink2">
                        {fmt(r!.got)} de {r!.base}
                      </span>
                    </span>
                    <span className="mt-1 block h-3.5 overflow-hidden rounded-full bg-line">
                      <i className="grow block h-full rounded-full" style={{ width: `${r!.rate * 100}%`, background: h.color }} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section {...st(4)} className="st flex items-baseline justify-between gap-3 px-1 text-[15px]">
            <span className="text-ink2">Días con algún registro</span>
            <span className="tabular-nums">
              {cov} de {n}
            </span>
          </section>
          <p className="px-1 text-[13px] text-mute">
            Un día sin registro no es un día fallado: puede que no lo anotaste. Por eso se cuenta aparte. Del {short(dates[0])} a hoy
          </p>
        </>
      )}
    </div>
  )
}

const fmt = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1))

function Legend({ kind }: { kind: 'cumplido' | 'parcial' | 'sin_registro' | 'descanso' }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="12" height="12" aria-hidden="true">
        {kind === 'cumplido' && <rect width="12" height="12" rx="3" fill="var(--sol)" />}
        {kind === 'parcial' && <rect width="12" height="12" rx="3" fill="var(--sol)" fillOpacity={0.4} />}
        {kind === 'sin_registro' && <rect x=".5" y=".5" width="11" height="11" rx="3" fill="none" stroke="var(--mute)" strokeDasharray="2 2" />}
        {kind === 'descanso' && <circle cx="6" cy="6" r="1.5" fill="var(--line)" />}
      </svg>
      {SAY[kind]}
    </span>
  )
}
