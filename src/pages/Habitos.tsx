import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { addTake, removeEvent, setDay, today, updateHabit, useData, type AppData } from '../data'
import { addDays, range } from '../domain'
import { ml, status, windowOf } from '../metrics'
import { kiara } from '../Kiara'
import { toast } from '../toast'
import { usePrefs } from '../App'
import { Brand, Dot, Icon, st } from '../ui'
import { L } from './MiDia'

function Knots7({ d, id }: { d: AppData; id: string }) {
  const t = today()
  return (
    <span className="flex items-center gap-1" aria-label="Últimos 7 días">
      {range(addDays(t, -6), t).map((x) => {
        const s = status(d, id, x, t)
        const cls = s === 'cumplido' ? 'bg-accent border-accent' : s === 'parcial' ? 'border-accent bg-[linear-gradient(90deg,var(--accent)_50%,transparent_50%)]' : s === 'sin_registro' || s === 'descanso' || s === 'no_programado' ? 'border-line' : 'border-accent'
        return <i key={x} title={x} className={`size-2.5 rounded-full border-[1.5px] ${cls}`} />
      })}
    </span>
  )
}

const lastOf = (d: AppData, id: string) => {
  const e = d.events.filter((x) => x.habit === id).sort((a, b) => b.date.localeCompare(a.date))[0]
  if (!e) return 'Sin registros'
  return e.date === today() ? 'Hoy' : new Date(e.date + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
}

export default function Habitos() {
  const d = useData()
  const list = Object.entries(d.habits).sort(([, a], [, b]) => a.order - b.order)
  const item = ([id, h]: (typeof list)[number], i: number) => (
    <Link key={id} to={`/habitos/${id}`} {...st(i)} className={`st grid min-h-[60px] grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line py-2 last:border-0 ${h.status === 'pausa' ? 'opacity-55' : ''}`}>
      <span className="relative text-ink2">
        <Icon name={h.icon} />
        <span className="absolute -right-1 -bottom-0.5 rounded-full border-2 border-card leading-[0]">
          <Dot color={h.color} />
        </span>
      </span>
      <span>
        <span className="block font-medium">{h.name}</span>
        <span className="block text-[14px] text-mute">{id === 'agua' ? `${L(ml(d.events, today()))} de 3.5 L hoy` : h.status === 'pausa' ? 'En pausa' : h.measure}</span>
      </span>
      {h.plan ? <Knots7 d={d} id={id} /> : <span className="text-[14px] text-mute">{lastOf(d, id)}</span>}
    </Link>
  )
  return (
    <div className="space-y-3 px-5 pb-36">
      <Brand />
      <h1 {...st(0)} className="st font-display text-[32px] leading-tight tracking-[-0.02em]">
        Hábitos
      </h1>
      <p {...st(1)} className="st text-ink2">
        Cuatro forman tu plan. Las demás suman
      </p>
      <p className="pt-2 text-[14px] font-medium text-mute">Tu plan, últimos 7 días</p>
      <section className="sheet px-4">{list.filter(([, h]) => h.plan).map(item)}</section>
      <p className="pt-2 text-[14px] font-medium text-mute">Las demás</p>
      <section className="sheet px-4">{list.filter(([, h]) => !h.plan).map((x, i) => item(x, i + 4))}</section>
    </div>
  )
}

function Field({ label, value, onSave }: { label: string; value?: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value ?? '')
  return (
    <label className="block">
      <span className="text-[14px] text-mute">{label}</span>
      <textarea rows={2} value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v !== (value ?? '') && onSave(v)} className="field mt-1 resize-y font-display text-[17px]" />
    </label>
  )
}

export function HabitoDetalle() {
  const { id = '' } = useParams()
  const d = useData()
  const nav = useNavigate()
  const [prefs] = usePrefs()
  const [sp] = useSearchParams()
  const t = today()
  const date = sp.get('d') || t
  const h = d.habits[id]
  if (!h) return null
  const ev = d.events.find((e) => e.habit === id && e.date === date)
  const w30 = windowOf(d, id, range(addDays(t, -29), t), t)
  const history = d.eventRows.filter((e) => e.data.habit === id).sort((a, b) => b.data.at.localeCompare(a.data.at)).slice(0, 8)
  const dayLabel = date === t ? 'hoy' : new Date(date + 'T12:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric' })
  const set = (v: string | number | null, extra = {}) => {
    const was = ev ? { value: ev.value, detail: ev.detail } : null
    setDay(id, date, v, 'Hábitos', extra)
    if (v !== null) kiara.look()
    toast(v === null ? `${h.name}: deshecho` : `${h.name}: registrado`, () => setDay(id, date, was?.value ?? null, 'Hábitos', was?.detail ? { detail: was.detail } : {}))
  }
  const opt = (on: boolean) => `tab min-h-11 px-3 text-[15px] ${on ? 'border-accent bg-accent text-[var(--on-accent)]' : 'bg-card'}`

  let register
  if (id === 'agua') {
    const water = ml(d.events, date)
    const takes = d.eventRows.filter((e) => e.data.habit === 'agua' && e.data.date === date)
    const add = (n: number) => {
      const eid = addTake(n, date, 'Agua')
      kiara.look()
      toast(`Agua +${n} ml`, () => removeEvent(eid))
    }
    register = (
      <>
        <p className="font-display text-[34px] leading-none">{L(water)}</p>
        <p className="mt-1 text-mute">de 3.5 L {dayLabel}</p>
        <div className="mt-3 h-3 overflow-hidden rounded bg-soft">
          <i className="grow block h-full rounded" style={{ width: `${Math.min(100, (water / 3500) * 100)}%`, background: h.color }} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className={opt(true)} onClick={() => add(prefs.bottle)}>
            +{prefs.bottle} ml
          </button>
          <button className={opt(false)} onClick={() => add(250)}>
            +250 ml
          </button>
        </div>
        <ul className="mt-3 text-[15px]">
          {takes.map((e) => (
            <li key={e.id} className="flex min-h-10 items-center justify-between border-b border-line last:border-0">
              <span>
                {e.data.value} {e.data.unit === 'vaso' ? 'vasos (registro anterior)' : 'ml'} <span className="text-mute">· {e.data.source}</span>
              </span>
              <button className="min-h-10 px-2 text-mute" onClick={() => removeEvent(e.id)}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
      </>
    )
  } else if (id === 'decision') {
    register = (
      <>
        <p className="text-[15px] text-mute">Cierre de {dayLabel}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button className={opt(ev?.value === 'mantuve')} onClick={() => set(ev?.value === 'mantuve' ? null : 'mantuve')}>
            Mantuve
          </button>
          <button className={opt(ev?.value === 'episodio')} onClick={() => set(ev?.value === 'episodio' ? null : 'episodio')}>
            Hubo episodio
          </button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {(
            [
              ['mantuve', w30.cumplidas],
              ['con episodio', w30.parciales],
              ['sin registro', w30.sin_registro],
            ] as const
          ).map(([l, n]) => (
            <div key={l}>
              <p className="font-display text-[28px] leading-none">{n}</p>
              <p className="text-[13px] text-mute">{l}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[13px] text-mute">Últimos 30 días. Un episodio no borra la historia</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link to="/ayuda" className={`${opt(false)} flex items-center justify-center`}>
            Pausa guiada
          </Link>
          <button className={opt(false)} onClick={() => toast(h.alt || 'Escribe tu alternativa abajo')}>
            Mi alternativa
          </button>
        </div>
      </>
    )
  } else if (id === 'comer') {
    const honesty = ev?.detail?.honestidad as string | undefined
    register = (
      <>
        <p className="text-[15px] text-mute">Según MyFitnessPal, {dayLabel}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(['en_rango', 'fuera'] as const).map((v) => (
            <button key={v} className={opt(ev?.value === v)} onClick={() => set(ev?.value === v ? null : v, { detail: { honestidad: honesty ?? null } })}>
              {v === 'en_rango' ? 'Dentro de mi rango' : 'Fuera de mi rango'}
            </button>
          ))}
        </div>
        {ev && (
          <>
            <p className="mt-4 text-[15px]">¿Qué tan honesto fuiste al registrar?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(['total', 'masomenos', 'salte'] as const).map((v) => (
                <button key={v} className={opt(honesty === v)} onClick={() => setDay(id, date, ev.value, 'Hábitos', { detail: { honestidad: v } })}>
                  {v === 'total' ? 'Totalmente' : v === 'masomenos' ? 'Más o menos' : 'Me salté cosas'}
                </button>
              ))}
            </div>
            {!honesty && <p className="mt-2 text-[14px] text-fail">Falta tu respuesta de honestidad para cerrar el registro</p>}
          </>
        )}
      </>
    )
  } else {
    register = (
      <>
        <button className={`${opt(!!ev)} w-full`} onClick={() => set(ev ? null : 1)}>
          {ev ? `Hecho ${dayLabel}. Toca para deshacer` : `Registrar ${dayLabel}`}
        </button>
        {id === 'ejercicio' && (
          <button className={`${opt(ev?.value === 'minima')} mt-2 w-full`} onClick={() => set(ev?.value === 'minima' ? null : 'minima')}>
            Hice la versión mínima
          </button>
        )}
      </>
    )
  }

  return (
    <div className="space-y-3 px-5 pb-36">
      <div className="flex items-center justify-between">
        <button onClick={() => nav(-1)} className="flex min-h-11 items-center text-ink2">
          ‹ Volver
        </button>
        <Brand />
      </div>
      <div {...st(0)} className="st flex items-center gap-3">
        <span className="text-ink2">
          <Icon name={h.icon} className="size-7" />
        </span>
        <h1 className="font-display text-[32px] leading-tight tracking-[-0.02em]">{h.name}</h1>
        <Dot color={h.color} size={10} />
      </div>
      <section {...st(1)} className="st sheet p-4">
        {register}
      </section>
      {h.plan && (
        <section {...st(2)} className="st sheet flex items-center justify-between p-4">
          <span className="text-[15px] text-mute">Últimos 7 días</span>
          <Knots7 d={d} id={id} />
        </section>
      )}
      <section {...st(3)} className="st sheet space-y-3 p-4">
        <Field label="Esto me importa porque…" value={h.why} onSave={(v) => updateHabit(id, { why: v })} />
        <Field label="Versión para un día difícil" value={h.min} onSave={(v) => updateHabit(id, { min: v })} />
        <Field label="Señal de que está aportando" value={h.signal} onSave={(v) => updateHabit(id, { signal: v })} />
        {id === 'decision' && <Field label="Mi alternativa cuando surge un impulso" value={h.alt} onSave={(v) => updateHabit(id, { alt: v })} />}
        <p className="text-[13px] text-mute">Tus razones vuelven en la revisión del domingo</p>
      </section>
      <section {...st(4)} className="st sheet p-4">
        <h2 className="font-display text-[19px]">Registros</h2>
        {history.length ? (
          <ul className="mt-2 text-[15px]">
            {history.map((e) => (
              <li key={e.id} className="flex min-h-10 items-center justify-between gap-2 border-b border-line last:border-0">
                <span>
                  {new Date(e.data.date + 'T12:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}
                  <span className="text-mute"> · {String(e.data.value) === '1' ? 'hecho' : String(e.data.value)}{e.data.unit ? ` ${e.data.unit}` : ''} · {e.data.source}</span>
                </span>
                <button className="min-h-10 px-2 text-mute" onClick={() => removeEvent(e.id)}>
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-mute">Todavía no hay registros</p>
        )}
      </section>
      <section {...st(5)} className="st sheet flex flex-wrap gap-2 p-4">
        <button className={opt(h.plan)} onClick={() => updateHabit(id, { plan: !h.plan })}>
          {h.plan ? 'En tu plan' : 'Agregar a tu plan'}
        </button>
        <button className={opt(h.status === 'pausa')} onClick={() => updateHabit(id, { status: h.status === 'pausa' ? 'activa' : 'pausa' })}>
          {h.status === 'pausa' ? 'En pausa, reactivar' : 'Pausar'}
        </button>
      </section>
    </div>
  )
}
