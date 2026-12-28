// El plan de cada hábito: cuándo, qué primero, qué si se complica. Y el ajuste cuando no está saliendo.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { probar, savePlan, setMomento, today, updateHabit, usePlan, usePlanes, useSaltos, type AppData } from './data'
import { addDays } from './domain'
import { ETAPA, METODO, SIN_PRESION, ajuste, arraigo, elAjuste, prueba, recordatorio, type Ajuste } from './metodo'
import { scheduleOn } from './metrics'
import { cueDe, minus } from './ahora'
import { Txt, color, useNotes } from './habitos/comun'
import { put, useRows } from './store'
import { toast } from './toast'
import { ParaManana } from './ahora'
import { Check } from './ui'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const DIAS_L = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

/** Días de la semana en que toca. Siempre queda al menos uno. */
function Dias({ days, onChange }: { days: number[]; onChange: (d: number[]) => void }) {
  return (
    <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Días">
      {DIAS.map((l, i) => (
        <button key={i} aria-pressed={days.includes(i)} aria-label={DIAS_L[i]} className="h-pick !px-0" onClick={() => onChange(days.includes(i) ? (days.length > 1 ? days.filter((x) => x !== i) : days) : [...days, i].sort())}>
          {l}
        </button>
      ))}
    </div>
  )
}

/** Un solo cambio, con su botón. Se prueba siete días y luego se ve si sirvió. */
export function AjusteCarta({ a, d, enlace }: { a: Ajuste; d: AppData; enlace?: boolean }) {
  const t = today()
  const [v, setV] = useState('')
  const h = d.habits[a.habit]
  const s = scheduleOn(d.schedules, a.habit, t)
  const [days, setDays] = useState(s?.days ?? [])
  const listo = () => toast('A prueba siete días')
  return (
    <section className="hab sheet p-4" style={{ ...color(h.color), borderColor: 'var(--h-line)' }}>
      <p className="text-[14px] font-medium text-[var(--h-ink)]">
        Un ajuste. Van {a.hechos} de {a.de} en dos semanas
      </p>
      <h2 className="mt-0.5 font-display text-[23px] leading-[1.08]">{a.titulo}</h2>
      <p className="mt-1 text-ink2">{a.detalle}</p>
      <div className="mt-3">
        {a.accion === 'hora' && (
          <button className="h-big" onClick={() => (setMomento(d, a.habit, { time: a.time }), probar(a, `a las ${a.time}`, { cue: undefined }), listo())}>
            Pasarlo a las {a.time}
          </button>
        )}
        {a.accion === 'chica' && (
          <button className="h-big" onClick={() => (probar(a, `en chico: ${minus(METODO[a.habit].chica)}`, { chicaHasta: addDays(t, 7) }), listo())}>
            Probar una semana en chico
          </button>
        )}
        {a.accion === 'ancla' && (
          <div className="flex flex-wrap gap-2">
            {METODO[a.habit].cues
              .filter(([c, x]) => x && c !== cueDe(d, a.habit))
              .map(([c, x]) => (
                <button key={c} className="h-pick" onClick={() => (setMomento(d, a.habit, { time: x }), probar(a, minus(c), { cue: c }), listo())}>
                  {c}
                </button>
              ))}
          </div>
        )}
        {a.accion === 'antojo' && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (v.trim()) (probar(a, `con ${minus(v.trim())}`, { antojo: v.trim() }), listo())
            }}
          >
            <input value={v} onChange={(e) => setV(e.target.value)} aria-label="Algo que te guste" placeholder={METODO[a.habit].antojo} className="field h-[52px] min-w-0 flex-1" />
            <button className="h-big !w-auto px-4">Juntar</button>
          </form>
        )}
        {a.accion === 'dias' && (
          <>
            <Dias days={days} onChange={setDays} />
            <button className="h-big mt-2" onClick={() => (setMomento(d, a.habit, { days }), probar(a, `${days.length} días a la semana`), listo())}>
              Dejar {days.length} {days.length === 1 ? 'día' : 'días'}
            </button>
          </>
        )}
      </div>
      <div className="mt-1 flex justify-between">
        <button className="min-h-11 text-[15px] text-ink2 underline underline-offset-4" onClick={() => (probar(a, ''), toast('Va. Se queda como está'))}>
          Dejarlo como está
        </button>
        {enlace && (
          <Link to={`/habitos/${a.habit}`} className="flex min-h-11 items-center text-[15px] text-ink2 underline underline-offset-4">
            Ver su plan
          </Link>
        )}
      </div>
    </section>
  )
}
/** El ajuste que más vale la pena hoy, de todos los hábitos. Uno. */
export function UnAjuste({ d }: { d: AppData }) {
  const a = elAjuste(d, useSaltos(), today(), usePlanes())
  return a ? <AjusteCarta key={a.habit + a.accion} a={a} d={d} enlace /> : null
}

/** Qué tan cerca está de salir solo. */
function Arraigo({ d, id }: { d: AppData; id: string }) {
  const { v, n } = arraigo(d, id, today())
  const X = (r: number) => 12 + (r / 90) * 296
  const Y = (y: number) => 92 - y * 76
  const curva = [...Array(46)].map((_, i) => `${X(i * 2)} ${Y(1 - 0.955 ** (i * 2)).toFixed(1)}`).join(' L')
  // Tu punto va sobre la curva, a la altura de tu arraigo
  const eq = Math.min(90, v ? Math.log(1 - v) / Math.log(0.955) : 0)
  return (
    <section className="sheet p-4">
      <h2 className="font-display text-[21px] leading-tight">{ETAPA(v)}</h2>
      <p className="text-[15px] text-ink2">{n ? `${n} ${n === 1 ? 'vez' : 'veces'} hecho. Cada una lo hace más automático` : 'La primera vez es la que más cuesta'}</p>
      <svg viewBox="0 0 320 112" className="mt-2 w-full" role="img" aria-label={`Arraigo estimado: ${Math.round(v * 100)} %`}>
        <path d={`M${curva} L${X(90)} 92 L12 92Z`} fill="var(--h-tint)" />
        <path d={`M${curva}`} fill="none" stroke="var(--h-line)" strokeWidth="6" strokeLinecap="round" />
        <path d={`M${curva}`} fill="none" stroke="var(--h-fill)" strokeWidth="6" strokeLinecap="round" pathLength={90} strokeDasharray={`${eq} 200`} opacity={eq ? 1 : 0} />
        <path d={`M${X(66)} 92V${Y(1 - 0.955 ** 66)}`} stroke="var(--mute)" strokeWidth="2" strokeDasharray="3 5" />
        <circle cx={X(eq)} cy={Y(v)} r="10" fill="var(--sol)" stroke="var(--card)" strokeWidth="4" />
        <text x={X(66)} y="107" textAnchor="middle" fontSize="13" fill="var(--mute)">
          66 veces
        </text>
      </svg>
      <p className="mt-1 text-[14px] text-mute">
        Es una estimación. En el estudio más citado tardó 66 días en promedio, con gente de 18 a 254, y faltar uno no lo echó a perder.{' '}
        <a href="https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit" target="_blank" rel="noreferrer" className="underline underline-offset-2">
          Ver el estudio
        </a>
      </p>
    </section>
  )
}

function Recordar({ days, time }: { days: number[]; time?: string }) {
  if (!time) return null
  if (time >= '20:00') return <p className="text-[14px] text-mute">De noche no hay avisos: así lo pediste</p>
  const r = recordatorio(days, time, today())
  const archivo = async () => {
    const f = new File([r.ics], 'un-momento.ics', { type: 'text/calendar' })
    try {
      if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
    const u = URL.createObjectURL(f)
    const a = Object.assign(document.createElement('a'), { href: u, download: f.name })
    a.click()
    setTimeout(() => URL.revokeObjectURL(u), 5000)
  }
  return (
    <div>
      <p className="mb-2 text-[15px] text-ink2">Que tu calendario te avise. Dirá «Un momento para mí», sin decir de qué</p>
      <div className="grid grid-cols-2 gap-2">
        <button className="h-quiet !min-h-12" onClick={() => void archivo()}>
          iPhone
        </button>
        <a className="h-quiet flex !min-h-12 items-center justify-center" href={r.google} target="_blank" rel="noreferrer">
          Google
        </a>
      </div>
    </div>
  )
}

export function PlanHabito({ d, id }: { d: AppData; id: string }) {
  const [plan] = usePlan(id)
  const saltos = useSaltos()
  const [edit, setEdit] = useState(false)
  const t = today()
  const h = d.habits[id]
  const m = METODO[id]
  const s = scheduleOn(d.schedules, id, t)
  const cue = cueDe(d, id, plan)
  const conHora = !['agua', 'terapia'].includes(id)
  const a = ajuste(d, id, saltos, t, plan)
  const p = prueba(d, id, plan, t)
  const chica = id === 'ejercicio' ? h.min || m.chica : m.chica
  const Fila = ({ k, children }: { k: string; children: React.ReactNode }) => (
    <p className="border-t-2 border-line py-2.5 leading-snug">
      <span className="block text-[14px] font-medium text-[var(--h-ink)]">{k}</span>
      {children}
    </p>
  )
  return (
    <>
      {p && p.que && (
        <section className="sheet p-4">
          <h2 className="font-display text-[21px] leading-tight">{p.mejor ? 'El cambio sirvió' : 'El cambio no movió mucho'}</h2>
          <p className="mt-1 text-ink2">
            Desde que lo probaste {p.que}: {p.hechos} de {p.de}. Antes ibas {p.antes} de {plan.prueba!.de}
          </p>
          <button className="h-quiet mt-3" onClick={() => savePlan(id, { prueba: undefined })}>
            {p.mejor ? 'Así se queda' : 'Probar otra cosa'}
          </button>
        </section>
      )}
      {a && a.accion !== 'firme' && <AjusteCarta key={a.accion} a={a} d={d} />}
      <section className="sheet overflow-hidden">
        <div className="bg-[var(--h-tint)] p-4">
          <p className="text-[14px] font-medium text-[var(--h-ink)]">{plan.ok ? 'Tu plan' : 'Una sugerencia. Hazla tuya'}</p>
          <p className="mt-0.5 font-display text-[23px] leading-[1.12]">
            {cue ? `${cue}: ` : ''}
            {cue ? minus(plan.paso || m.paso) : plan.paso || m.paso}
          </p>
        </div>
        <div className="px-4 pb-4">
          {edit ? (
            <div className="space-y-4 pt-4">
              {conHora && (
                <div>
                  <p className="mb-2 text-[15px]">¿Qué lo dispara?</p>
                  <div className="flex flex-wrap gap-2">
                    {m.cues.map(([c, x]) => (
                      <button key={c} aria-pressed={cue === c} className="h-pick" onClick={() => (savePlan(id, { cue: c }), x && setMomento(d, id, { time: x }))}>
                        {c}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3">
                    <Txt label="O con tus palabras" value={plan.cue} placeholder="Al cerrar la laptop" onSave={(v) => savePlan(id, { cue: v.trim() })} />
                  </div>
                </div>
              )}
              {conHora && (
                <label className="block">
                  <span className="text-[15px]">Más o menos a las</span>
                  <input type="time" value={s?.time ?? ''} onChange={(e) => e.target.value && setMomento(d, id, { time: e.target.value })} className="field mt-1 h-[52px]" />
                </label>
              )}
              {conHora && (
                <div>
                  <p className="mb-2 text-[15px]">Días</p>
                  <Dias days={s?.days ?? []} onChange={(days) => setMomento(d, id, { days })} />
                </div>
              )}
              <Txt label="El primer movimiento, bien chico" value={plan.paso} placeholder={m.paso} onSave={(v) => savePlan(id, { paso: v.trim() })} />
              {id === 'ejercicio' && <Txt label="Si se complica" value={h.min} placeholder={m.chica} onSave={(v) => updateHabit(id, { min: v })} />}
              <Txt label="Algo que te guste y solo vaya con esto" value={plan.antojo} placeholder={m.antojo} onSave={(v) => savePlan(id, { antojo: v.trim() })} />
              {conHora && s && <Recordar days={s.days} time={s.time} />}
              <button className="h-big" onClick={() => (savePlan(id, { ok: true }), setEdit(false), toast('Plan guardado'))}>
                Este es mi plan
              </button>
            </div>
          ) : (
            <>
              <Fila k="Si se complica">{chica}, y ya cuenta</Fila>
              <Fila k="Para que se antoje">{plan.antojo || <span className="text-mute">Por ejemplo: {minus(m.antojo)}</span>}</Fila>
              <div className="border-t-2 border-line py-2.5">
                <button aria-pressed={!!plan.listo} onClick={() => savePlan(id, { listo: !plan.listo })} className="flex min-h-12 w-full items-center gap-3 text-left leading-snug">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-[11px] border-2 [&_svg]:size-4 [&_svg]:fill-none [&_svg]:stroke-white [&_svg]:stroke-[3.4] ${plan.listo ? 'border-[var(--h-edge)] bg-[var(--h-fill)]' : 'border-[var(--h-line)]'}`}>{plan.listo && <Check />}</span>
                  <span>
                    <span className="block text-[14px] font-medium text-[var(--h-ink)]">Prepara el terreno una vez</span>
                    {m.entorno}
                  </span>
                </button>
              </div>
              <div className={`grid gap-2 ${plan.ok ? '' : 'grid-cols-2'}`}>
                {!plan.ok && (
                  <button className="h-big" onClick={() => (savePlan(id, { ok: true, ...(plan.cue || !conHora ? {} : { cue }) }), toast('Es tu plan'))}>
                    Así la quiero
                  </button>
                )}
                <button className="h-quiet" onClick={() => setEdit(true)}>
                  Cambiarlo
                </button>
              </div>
              <p className="mt-3 text-[14px] leading-snug text-mute">
                {m.porque}.{' '}
                <a href={m.fuente} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  Ver el estudio
                </a>
              </p>
            </>
          )}
        </div>
      </section>
      {!SIN_PRESION.includes(id) && id !== 'gastos' && <Arraigo d={d} id={id} />}
    </>
  )
}

/** Lo que se deja listo hoy para que mañana cueste menos. */
export function Preparar({ d }: { d: AppData }) {
  const { list, done } = ParaManana(d, useRows<{ done: string[] }>('listo'))
  const t = today()
  return (
    <section className="sheet p-4">
      <h2 className="font-display text-[23px] leading-tight">Deja listo mañana</h2>
      <p className="text-[15px] text-ink2">Dos minutos hoy te quitan el pretexto mañana</p>
      <div className="mt-3 space-y-2">
        {list.map((id) => {
          const on = done.includes(id)
          return (
            <button key={id} aria-pressed={on} onClick={() => put('listo', t, { done: on ? done.filter((x) => x !== id) : [...done, id] })} className="hab h-pick flex !min-h-14 items-center gap-3 text-left" style={{ ...color(d.habits[id].color), width: '100%' }}>
              <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-current [&_svg]:size-4 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:stroke-[3.4]`}>{on && <Check />}</span>
              {METODO[id].noche}
            </button>
          )
        })}
      </div>
    </section>
  )
}

/** Quedaste de algo con ella para hoy o ya se pasó. Sin decir qué, solo aquí adentro. */
export function useCompromisos() {
  const t = today()
  return useNotes('camila', 'compromiso').filter((n) => !n.data.done && n.data.when && n.data.when <= t).length
}
