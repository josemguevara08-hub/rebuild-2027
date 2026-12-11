import { useState } from 'react'
import { Link } from 'react-router-dom'
import { today, useData, type AppData } from '../data'
import { addDays, parse, range } from '../domain'
import { coverage, status, windowOf, type Status } from '../metrics'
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
  const rates = Object.entries(d.habits)
    .filter(([, h]) => h.status === 'activa')
    .map(([id, h]) => ({ id, h, r: rateOf(d, id, dates, t) }))
    .filter((x) => x.r)
    .sort((a, b) => a.r!.rate - b.r!.rate)
  const planRates = rates.filter((x) => x.h.plan)
  const weakest = planRates[0]

  // Gráfica: una columna por día, una celda por hábito del plan, de arriba hacia abajo en el orden del plan.
  const W = 340
  const labelW = 0
  const colW = (W - labelW) / n
  const cell = 14
  const gap = 4
  const H = plan.length * (cell + gap)
  const cellW = Math.max(4, Math.min(22, colW - (n > 14 ? 2 : 4)))

  return (
    <div className="space-y-3 px-5 pb-36">
      <Brand />
      <div {...st(0)} className="st flex items-end justify-between gap-3">
        <h1 className="font-display text-[32px] leading-tight tracking-[-0.02em]">Analíticos</h1>
        <div className="flex rounded-full border border-line bg-card p-0.5" role="group" aria-label="Ventana de días">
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
              {weakest && weakest.r!.rate < 1
                ? `${weakest.h.name} es el que más se complica: ${fmt(weakest.r!.got)} de ${weakest.r!.base} días`
                : 'Tu plan se sostuvo todos los días que tocaba'}
            </h2>
            <p className="mt-1 text-[14px] text-mute">Cuenta solo los días programados ya cerrados. Un parcial vale medio</p>
          </section>

          <section {...st(2)} className="st sheet p-4">
            <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-mute">
              <Legend kind="cumplido" /> <Legend kind="parcial" /> <Legend kind="sin_registro" /> <Legend kind="descanso" />
            </div>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
              <div className="flex flex-col pt-px" style={{ gap }}>
                {plan.map(([id, h]) => (
                  <span key={id} className="flex items-center text-[12px] leading-none text-ink2" style={{ height: cell }}>
                    {h.name.replace('Mi ', '')}
                  </span>
                ))}
              </div>
              <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full overflow-visible" role="img" aria-label={`Plan por día, últimos ${n} días`}>
                {dates.map((x, i) => {
                  const cx = labelW + i * colW + colW / 2
                  const on = sel === x
                  return (
                    <g key={x} onClick={() => setSel(on ? null : x)} className="cursor-pointer">
                      <rect x={labelW + i * colW} y={-2} width={colW} height={H + 4} fill={on ? 'var(--soft)' : 'transparent'} rx={4} />
                      {plan.map(([id], r) => {
                        const s = status(d, id, x, t)
                        const y = r * (cell + gap)
                        const common = { x: cx - cellW / 2, y, width: cellW, height: cell, rx: 3 }
                        if (s === 'cumplido') return <rect key={id} {...common} fill="var(--accent)" className="bar-in" style={{ animationDelay: `${i * 12}ms` }} />
                        if (s === 'parcial') return <rect key={id} {...common} fill="var(--accent)" fillOpacity={0.35} className="bar-in" style={{ animationDelay: `${i * 12}ms` }} />
                        if (s === 'sin_registro' || s === 'omitido')
                          return <rect key={id} {...common} x={common.x + 0.75} y={y + 0.75} width={cellW - 1.5} height={cell - 1.5} fill="none" stroke="var(--mute)" strokeWidth={1} strokeDasharray="2 2" />
                        if (s === 'pendiente') return <rect key={id} {...common} fill="none" stroke="var(--line)" strokeWidth={1} />
                        return <circle key={id} cx={cx} cy={y + cell / 2} r={1.5} fill="var(--line)" />
                      })}
                      {(i === 0 || i === n - 1 || (n <= 14 && i % 7 === 0) || x === sel) && (
                        <text x={cx} y={H + 14} textAnchor="middle" fontSize={10} fill={on ? 'var(--ink)' : 'var(--mute)'}>
                          {i === n - 1 ? 'hoy' : parse(x).getDate()}
                        </text>
                      )}
                    </g>
                  )
                })}
              </svg>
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
              <p className="mt-2 text-[13px] text-mute">Toca un día para ver el detalle</p>
            )}
          </section>

          <section {...st(3)} className="st sheet p-4">
            <h2 className="font-display text-[19px]">Hábito por hábito</h2>
            <p className="text-[13px] text-mute">Del que más se complica al que mejor se sostiene</p>
            <ul className="mt-3 space-y-3">
              {rates.map(({ id, h, r }) => (
                <li key={id}>
                  <Link to={`/habitos/${id}`} className="block">
                    <span className="flex items-baseline justify-between text-[15px]">
                      <span>
                        {h.name}
                        {h.plan && <span className="text-mute"> · plan</span>}
                      </span>
                      <span className="tabular-nums text-ink2">
                        {fmt(r!.got)} de {r!.base}
                      </span>
                    </span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded bg-soft">
                      <i className="grow block h-full rounded" style={{ width: `${r!.rate * 100}%`, background: id === weakest?.id && r!.rate < 1 ? 'var(--accent)' : 'var(--mute)' }} />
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
        {kind === 'cumplido' && <rect width="12" height="12" rx="3" fill="var(--accent)" />}
        {kind === 'parcial' && <rect width="12" height="12" rx="3" fill="var(--accent)" fillOpacity={0.35} />}
        {kind === 'sin_registro' && <rect x=".5" y=".5" width="11" height="11" rx="3" fill="none" stroke="var(--mute)" strokeDasharray="2 2" />}
        {kind === 'descanso' && <circle cx="6" cy="6" r="1.5" fill="var(--line)" />}
      </svg>
      {SAY[kind]}
    </span>
  )
}
