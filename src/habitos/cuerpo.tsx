// Ejercicio, Agua, Comer bien y Skincare: cada uno con su instrumento.
import { useState } from 'react'
import { FOCO, SKIN, addTake, patchDay, removeEvent, setSkin, skinDone, turnos } from '../data'
import { addDays, dow, range } from '../domain'
import { ml } from '../metrics'
import { trago } from '../metodo'
import { kiara } from '../Kiara'
import { toast } from '../toast'
import { usePrefs } from '../App'
import { Add, Big, Out, Panel, Pick, Quitar, Ring, fecha, reloj, useCard, useTimer, type P } from './comun'

const L = (n: number) => `${Number((n / 1000).toFixed(2))} L`

// ───────── Ejercicio: una barra que se carga con cada sesión de la semana ─────────
export function Barra({ n, goal = 5, className = '' }: { n: number; goal?: number; className?: string }) {
  const H = [74, 66, 58, 50, 42]
  return (
    <svg viewBox="0 0 320 90" className={className} role="img" aria-label={`${n} de ${goal} sesiones esta semana`}>
      <rect x="6" y="42" width="308" height="6" rx="3" fill="var(--mute)" />
      {H.slice(0, goal).map((h, i) => {
        const on = i < n
        const w = 15
        const x = 112 - i * (w + 3)
        const p = { y: 45 - h / 2, width: w, height: h, rx: 4, fill: on ? 'var(--h-fill)' : 'var(--card)', stroke: on ? 'var(--h-fill)' : 'var(--h-line)', strokeWidth: 1.5, strokeDasharray: on ? undefined : '3 3' }
        return (
          <g key={i} className={on ? 'bar-in' : ''} style={{ transformBox: 'fill-box', animationDelay: `${i * 70}ms` }}>
            <rect x={x} {...p} />
            <rect x={320 - x - w} {...p} />
          </g>
        )
      })}
    </svg>
  )
}
const semana = (date: string) => range(addDays(date, -dow(date)), addDays(date, 6 - dow(date)))
export const TECNICA = ['Forzada', 'Normal', 'Cómoda']

export function Ejercicio({ d, date, isToday, ev, set }: P) {
  const wk = semana(date)
  const n = new Set(d.events.filter((e) => e.habit === 'ejercicio' && wk.includes(e.date)).map((e) => e.date)).size
  const [c, setC] = useCard('ejercicio', { foco: [] as string[], de: '' })
  const gym = useTimer('gym')
  const walk = useTimer('caminata', (dur) => set('minima', { minutos: dur / 60 }))
  const det = (ev?.detail ?? {}) as { foco?: string[]; minutos?: number; tecnica?: string }
  // Toca el músculo que lleva más tiempo sin salir en tus registros
  const orden = turnos(d.events, date)
  const sugerido = orden[0]
  const elegido = c.de === date ? c.foco : [sugerido[0]]
  const foco = ev ? (det.foco ?? []) : elegido
  const pick = (f: string) => {
    const next = foco.includes(f) ? foco.filter((x) => x !== f) : [...foco, f]
    if (ev) patchDay('ejercicio', date, { foco: next })
    else setC({ foco: next, de: date })
  }
  const tec = d.events.filter((e) => e.habit === 'ejercicio' && e.detail?.tecnica).sort((a, b) => a.date.localeCompare(b.date)).slice(-8)
  const chips = (
    <div className="flex flex-wrap justify-center gap-2">
      {FOCO.map((f) => (
        <Pick key={f} on={foco.includes(f)} onClick={() => pick(f)}>
          {f}
        </Pick>
      ))}
    </div>
  )
  return {
    hero: (
      <>
        <Barra n={Math.min(5, n)} className="w-full" />
        <p className="mt-1 text-center text-[15px] text-ink2">{n >= 5 ? 'Barra completa: cinco sesiones esta semana' : `${n} de 5 discos esta semana`}</p>
        {walk.on ? (
          <div className="mt-4 text-center">
            <Ring v={walk.passed / walk.dur} size={180}>
              <span className="font-display text-[40px] leading-none">{reloj(walk.left)}</span>
              <span className="block text-[14px] text-mute">de caminata</span>
            </Ring>
            <p className="mt-2 text-[15px] text-ink2">Al terminar se registra solo</p>
            <Big quiet className="mt-3" onClick={walk.stop}>
              Cancelar
            </Big>
          </div>
        ) : ev?.value === 'minima' ? (
          <div className="mt-4 text-center">
            <p className="font-display text-[24px]">Caminaste, y cuenta</p>
            <button onClick={() => set(null)} className="mt-1 min-h-11 text-[15px] text-mute underline underline-offset-4">
              Deshacer
            </button>
          </div>
        ) : (
          <>
            <div className="mt-5 text-center">
              <p className="text-[15px] text-ink2">{ev ? 'Entrenaste' : isToday ? 'Hoy toca' : 'Ese día tocaba'}</p>
              <p className="font-display text-[34px] leading-tight">{foco.join(' y ').toLowerCase().replace(/^./, (x) => x.toUpperCase()) || 'Elige qué'}</p>
              {!ev && c.de !== date && sugerido[1] && <p className="text-[14px] text-mute">No sale desde el {fecha(sugerido[1], { day: 'numeric', month: 'long' })}</p>}
            </div>
            {!ev && isToday && !gym.on && (
              <Big className="mt-3" onClick={() => gym.start(0)}>
                Ya llegué al gym
              </Big>
            )}
            {!ev && gym.on && (
              <p className="mt-2 text-center">
                <span className="font-display text-[40px] leading-none">{reloj(gym.passed)}</span>
                <button onClick={gym.stop} className="ml-3 min-h-11 text-[15px] text-mute underline underline-offset-4">
                  Cancelar
                </button>
              </p>
            )}
            <div className="mt-3">{chips}</div>
            <p className="mt-5 mb-2 text-center">{ev ? 'Técnica' : 'Al terminar, ¿cómo sentiste la técnica?'}</p>
            <div className="grid grid-cols-3 gap-2">
              {TECNICA.map((x) => (
                <button key={x} aria-pressed={det.tecnica === x} onClick={() => (ev ? patchDay('ejercicio', date, { tecnica: x }) : (set(1, { foco, tecnica: x, ...(gym.on ? { minutos: Math.max(1, Math.round(gym.passed / 60)) } : {}) }), gym.stop()))} className="h-pick !min-h-16 !rounded-[14px] !px-1">
                  <svg viewBox="0 0 60 20" className="mx-auto w-11" aria-hidden="true">
                    <path d={x === 'Forzada' ? 'M2 10l7-7 7 14 7-14 7 14 7-14 7 14 7-14 7 7' : x === 'Normal' ? 'M2 10q7-9 14 0t14 0 14 0 14 0' : 'M2 12q28-7 56 0'} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {x}
                </button>
              ))}
            </div>
            <p className="mt-2 text-center text-[14px] text-mute">{ev ? 'Sesión registrada' : 'Con ese toque queda registrada la sesión'}</p>
            {ev ? (
              <button onClick={() => set(null)} className="mx-auto mt-1 block min-h-11 text-[15px] text-mute underline underline-offset-4">
                Deshacer
              </button>
            ) : (
              <Big quiet className="mt-3" onClick={() => (isToday ? walk.start(15 * 60) : set('minima'))}>
                Día difícil: caminar 15 min
              </Big>
            )}
          </>
        )}
      </>
    ),
    more: (
      <>
        {tec.length > 1 && (
          <Panel title="Tu técnica" side="últimas sesiones">
            <div className="flex h-20 items-end gap-2">
              {tec.map((e) => {
                const v = TECNICA.indexOf(String(e.detail!.tecnica)) + 1
                return <i key={e.date} title={`${e.date}: ${e.detail!.tecnica}`} className="flex-1 rounded-t-md" style={{ height: `${v * 33}%`, background: v === 3 ? 'var(--h-fill)' : 'var(--h-line)' }} />
              })}
            </div>
            <p className="mt-2 text-[14px] text-mute">Más alto es más cómoda. Repetir el peso también cuenta</p>
          </Panel>
        )}
        <Panel title="Último turno de cada músculo">
          {[...orden].map(([f, x]) => (
            <div key={f} className="flex justify-between py-1.5 text-[15px]">
              <span>{f}</span>
              <span className="text-mute">{x ? fecha(x, { weekday: 'short', day: 'numeric', month: 'short' }) : 'Sin registro'}</span>
            </div>
          ))}
          <p className="mt-2 text-[14px] text-mute">Series y pesos siguen en Liftoff</p>
        </Panel>
      </>
    ),
  }
}

// ───────── Agua: la botella del día. Se toca y se llena ─────────
export function Botella({ v, className = '', marks = 5 }: { v: number; className?: string; marks?: number }) {
  const lvl = 214 - Math.min(1, v) * 176
  return (
    <svg viewBox="0 0 120 230" className={className} aria-hidden="true">
      <defs>
        <clipPath id="bot">
          <path d="M46 24h28v12c0 9 22 14 22 36v130c0 10-7 16-16 16H40c-9 0-16-6-16-16V72c0-22 22-27 22-36z" />
        </clipPath>
      </defs>
      <g clipPath="url(#bot)">
        <rect width="120" height="230" fill="var(--card)" />
        <g style={{ transform: `translateY(${lvl}px)`, transition: 'transform .9s var(--ease)' }}>
          <path d="M0 6 Q15 0 30 6 T60 6 T90 6 T120 6 T150 6 T180 6 T210 6 T240 6 V230 H0Z" fill="var(--h-fill)" opacity=".88" style={{ animation: 'ola 5s linear infinite' }} />
        </g>
      </g>
      {[...Array(marks - 1)].map((_, i) => (
        <path key={i} d={`M82 ${214 - ((i + 1) / marks) * 176}h12`} stroke="var(--mute)" strokeWidth="1.5" />
      ))}
      <path d="M46 24h28v12c0 9 22 14 22 36v130c0 10-7 16-16 16H40c-9 0-16-6-16-16V72c0-22 22-27 22-36z" fill="none" stroke="var(--h-ink)" strokeWidth="3" />
      <rect x="42" y="8" width="36" height="16" rx="4" fill="var(--h-ink)" />
    </svg>
  )
}
export function Agua({ d, date, isToday, day }: P) {
  const [prefs] = usePrefs()
  const water = ml(d.events, date)
  const goal = 3500
  const takes = d.eventRows.filter((e) => e.data.habit === 'agua' && e.data.date === date).sort((a, b) => b.data.at.localeCompare(a.data.at))
  const add = (n: number) => {
    const id = addTake(n, date, 'Agua')
    kiara.look()
    toast(`Agua +${n} ml`, () => removeEvent(id))
  }
  // Ritmo: de 8 a. m. a 8 p. m., parejo. De noche ya no se apura
  const now = new Date()
  const f = Math.min(1, Math.max(0, (now.getHours() + now.getMinutes() / 60 - 8) / 12))
  const left = Math.max(0, goal - water)
  const behind = f * goal - water
  const b = Math.ceil(left / prefs.bottle)
  const msg = !left ? 'Meta cumplida. Lo demás es por gusto' : !isToday ? `Faltaron ${L(left)}` : now.getHours() >= 20 || now.getHours() < 5 ? `Ya es noche. Toma lo que se te antoje y mañana sigues` : behind > prefs.bottle ? `A esta hora irías en ${L(Math.round((f * goal) / 50) * 50)}. Una botella te acerca` : `Vas a buen ritmo. ${b === 1 ? 'Falta una botella' : `Faltan ${b} botellas`}`
  const [otro, setOtro] = useState(350)
  const total = Math.ceil(goal / prefs.bottle)
  const van = Math.floor(water / prefs.bottle)
  return {
    hero: (
      <>
        <div className="flex items-center gap-5">
          <button onClick={() => add(prefs.bottle)} aria-label={`Agregar una botella de ${prefs.bottle} ml`} className="w-[132px] shrink-0 transition-transform active:scale-95">
            <Botella v={water / goal} className="w-full" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[44px] leading-none">{L(water)}</p>
            <p className="mt-1 text-ink2">de {L(goal)} {day}</p>
            <p className="mt-3 text-[15px]">{msg}</p>
          </div>
        </div>
        <Big className="mt-4" onClick={() => add(prefs.bottle)}>
          Me acabé una botella, +{prefs.bottle} ml
        </Big>
        <div className="mt-2 grid grid-cols-[1fr_1.5fr] gap-2">
          <Big quiet onClick={() => add(250)}>
            Vaso, +250
          </Big>
          <div className="grid grid-cols-[44px_1fr_44px] items-center rounded-[14px] border border-[var(--h-line)] bg-card">
            <button aria-label="Menos" className="min-h-12 text-[22px]" onClick={() => setOtro(Math.max(50, otro - 50))}>
              −
            </button>
            <button className="min-h-12 font-medium whitespace-nowrap" onClick={() => add(otro)}>
              +{otro} ml
            </button>
            <button aria-label="Más" className="min-h-12 text-[22px]" onClick={() => setOtro(Math.min(1500, otro + 50))}>
              +
            </button>
          </div>
        </div>
      </>
    ),
    more: (
      <>
        <Panel title="Una por momento" side={`${Math.min(van, total)} de ${total}`}>
          <ul className="grid gap-1.5">
            {[...Array(Math.min(total, 10))].map((_, i) => (
              <li key={i} className={`flex min-h-11 items-center gap-3 rounded-[14px] px-3 ${i === van ? 'bg-[var(--h-tint)] font-medium' : i < van ? 'text-mute' : ''}`}>
                <svg viewBox="0 0 24 30" className="w-5" aria-hidden="true">
                  <path d="M12 2s9 10 9 17a9 9 0 0 1-18 0c0-7 9-17 9-17z" fill={i < van ? 'var(--h-fill)' : 'var(--card)'} stroke="var(--h-fill)" strokeWidth="2.4" />
                </svg>
                {trago(i, total)}
              </li>
            ))}
          </ul>
        </Panel>
    {takes.length ? (
      <Panel title="Tomas" side={day}>
        <ul>
          {takes.map((e) => (
            <li key={e.id} className="flex items-center gap-3 border-b border-line last:border-0">
              <span className="w-16 text-[15px] text-mute">{new Date(e.data.at).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}</span>
              <i className="h-2 rounded-full bg-[var(--h-fill)]" style={{ width: `${Math.min(45, (Number(e.data.value) / 1500) * 60)}%` }} />
              <span className="flex-1">
                {e.data.value} {e.data.unit === 'vaso' ? 'vasos' : 'ml'}
              </span>
              <Quitar what={`${e.data.value} ml`} onClick={() => removeEvent(e.id)} />
            </li>
          ))}
        </ul>
      </Panel>
    ) : null}
      </>
    ),
  }
}

// ───────── Comer bien: el plato se cierra en tres pasos. Los números viven en MyFitnessPal ─────────
export function Plato({ rango, honesto, className = '' }: { rango?: string; honesto?: string; className?: string }) {
  const on = rango === 'en_rango'
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <circle cx="100" cy="100" r="92" fill="var(--card)" stroke="var(--h-ink)" strokeWidth="3" />
      <circle cx="100" cy="100" r="66" fill="none" stroke="var(--h-line)" strokeWidth="2" />
      <g opacity={rango ? 1 : 0.25} style={{ transition: 'opacity .4s' }}>
        <path d="M100 100V40a60 60 0 0 0-60 60z" fill={on ? '#8fae57' : 'var(--h-line)'} />
        <path d="M100 100h60a60 60 0 0 0-60-60z" fill={on ? '#d9a25c' : 'var(--h-line)'} />
        <path d="M100 100H40a60 60 0 0 0 120 0z" fill={on ? '#c26d4d' : 'var(--h-line)'} opacity=".9" />
        <path d="M100 40v60M40 100h120" stroke="var(--card)" strokeWidth="5" />
      </g>
      {honesto && (
        <g>
          <circle cx="100" cy="100" r="24" fill="var(--h-fill)" />
          <path d="M89 101l8 8 15-17" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  )
}
export function Comer({ date, day, ev, set }: P) {
  const hon = ev?.detail?.honestidad as string | undefined
  const rango = ev?.value === 'en_rango' || ev?.value === 'fuera' ? (ev.value as string) : undefined
  return {
    hero: (
      <>
        <Plato rango={rango} honesto={hon} className="mx-auto w-44" />
        <p className="mt-2 text-center font-display text-[21px]">{!rango ? `¿Cómo quedó tu día${day === 'hoy' ? '' : ` del ${day}`}?` : !hon ? 'Falta una pregunta' : 'Día cerrado'}</p>
        <div className="mt-4 space-y-2">
          <Out href="https://www.myfitnesspal.com/food/diary">Abrir MyFitnessPal</Out>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['en_rango', 'Dentro de mi rango'],
                ['fuera', 'Fuera de mi rango'],
              ] as const
            ).map(([v, l]) => (
              <button key={v} aria-pressed={rango === v} onClick={() => (rango === v ? set(null) : patchDay('comer', date, { honestidad: hon ?? null }, v))} className="h-pick !min-h-14 !rounded-[14px] !px-2">
                {l}
              </button>
            ))}
          </div>
        </div>
        {rango && (
          <div className="st mt-4">
            <p className="mb-2">¿Qué tan honesto fue tu registro?</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['total', 'Total'],
                  ['masomenos', 'Más o menos'],
                  ['salte', 'Me salté cosas'],
                ] as const
              ).map(([v, l]) => (
                <button key={v} aria-pressed={hon === v} onClick={() => patchDay('comer', date, { honestidad: v })} className="h-pick !min-h-14 !rounded-[14px] !px-1 text-[15px] leading-tight">
                  {l}
                </button>
              ))}
            </div>
          </div>
        )}
        {rango === 'fuera' && hon && <p className="mt-4 text-center text-[15px] text-ink2">Es un dato, no una deuda. El día queda cerrado</p>}
      </>
    ),
  }
}

// ───────── Skincare: la repisa de la mañana y la de la noche ─────────
const SHAPES = [
  'M14 20h32v52a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6zM22 8h16v12H22z', // bomba
  'M10 40h40v32a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6zM12 28h36v12H12z', // tarro
  'M18 26h24l5 46a6 6 0 0 1-6 6H19a6 6 0 0 1-6-6zM22 10h16v16H22z', // tubo
]
export function Skincare({ date, ev }: P) {
  const [c, setC] = useCard('skincare', SKIN)
  const [t, setT] = useState<'am' | 'pm'>(new Date().getHours() < 15 ? 'am' : 'pm')
  const [edit, setEdit] = useState(false)
  const got = (k: 'am' | 'pm') => skinDone(ev, k, c[k])
  const full = (k: 'am' | 'pm', x = got(k)) => c[k].length > 0 && c[k].every((p) => x.includes(p))
  const save = (list: string[]) => {
    if (list.length > got(t).length && full(t, list)) kiara.look()
    setSkin(date, t, list)
  }
  const nxt = c[t].find((p) => !got(t).includes(p))
  return {
    hero: (
      <>
        <div className="grid grid-cols-2 gap-1 rounded-full bg-card p-1">
          {(['am', 'pm'] as const).map((k) => (
            <button key={k} aria-pressed={t === k} onClick={() => setT(k)} className={`min-h-11 rounded-full font-medium transition-colors ${t === k ? 'bg-[var(--h-fill)] text-white' : ''}`}>
              {k === 'am' ? 'Mañana' : 'Noche'}
              {full(k) ? ' ✓' : ''}
            </button>
          ))}
        </div>
        <div key={t} className="mt-6 flex justify-center gap-4 border-b-[6px] border-[var(--h-ink)] px-2">
          {c[t].map((p, i) => {
            const on = got(t).includes(p)
            return (
              <button key={p} aria-pressed={on} onClick={() => save(on ? got(t).filter((x) => x !== p) : [...got(t), p])} className="st flex min-w-0 max-w-[104px] flex-1 flex-col items-center justify-end transition-transform active:scale-95" style={{ ['--i' as string]: i }}>
                <span className={`mb-1 text-center text-[14px] leading-tight ${on ? 'text-mute line-through' : ''}`}>{p}</span>
                <svg viewBox="0 0 60 80" className="w-full max-w-[84px]" aria-hidden="true">
                  <path d={SHAPES[i % 3]} fill={on ? 'var(--h-fill)' : 'var(--card)'} stroke="var(--h-ink)" strokeWidth="2.5" strokeLinejoin="round" style={{ transition: 'fill .35s' }} />
                  {on && <path d="M21 54l7 7 13-15" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />}
                </svg>
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-center">{nxt ? `Sigue: ${nxt.toLowerCase()}` : t === 'am' ? 'Listo para salir' : 'Listo para dormir'}</p>
        {nxt && (
          <Big quiet className="mt-3" onClick={() => save(c[t])}>
            Ya hice toda la rutina
          </Big>
        )}
      </>
    ),
    more: (
      <Panel title="Mis productos" side={<button className="min-h-11 text-accent underline underline-offset-4" onClick={() => setEdit(!edit)}>{edit ? 'Listo' : 'Cambiar'}</button>}>
        {edit ? (
          <>
            {c[t].map((p) => (
              <div key={p} className="flex items-center justify-between border-b border-line">
                {p}
                <Quitar what={p} onClick={() => setC({ [t]: c[t].filter((x) => x !== p) })} />
              </div>
            ))}
            <div className="mt-3">
              <Add label="Producto nuevo" placeholder={`Agregar a la ${t === 'am' ? 'mañana' : 'noche'}`} cta="Agregar" onAdd={(p) => !c[t].includes(p) && setC({ [t]: [...c[t], p] })} />
            </div>
          </>
        ) : (
          <p className="text-[15px] text-mute">
            {t === 'am' ? 'Mañana' : 'Noche'}: {c[t].join(', ').toLowerCase() || 'nada todavía'}
          </p>
        )}
      </Panel>
    ),
  }
}
