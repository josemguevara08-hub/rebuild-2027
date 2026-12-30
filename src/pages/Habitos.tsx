// Portada de Hábitos y el marco que comparten las 14 pantallas propias.
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { SKIN, addTake, removeEvent, setDay, skinDone, today, updateHabit, useData, type AppData, type Note } from '../data'
import { addDays, dow, range } from '../domain'
import { ml, status, windowOf } from '../metrics'
import { NOMBRE_NIVEL, OBJETOS, destapadas, dias, gracia, nivel, region, REGIONES, siguiente } from '../aventura'
import { read, useRows } from '../store'
import { Kiara, kiara } from '../Kiara'
import { toast } from '../toast'
import { usePrefs } from '../App'
import { Brand, Check, st } from '../ui'
import { Txt, color, fecha, type P } from '../habitos/comun'
import { Agua, Comer, Ejercicio, Skincare } from '../habitos/cuerpo'
import { Decision, Diario, Gracias, Meditar, Terapia } from '../habitos/mente'
import { Gastos } from '../habitos/gastos'
import { Camila, Frances, Libros, Ukelele } from '../habitos/oficio'
import { Objeto } from '../habitos/objetos'
import { Tarjeta } from '../habitos/tarjeta'
import { useFila, useHora } from '../ahora'
import { SIN_PRESION } from '../metodo'
import { PlanHabito } from '../plan'
import { MiniMapa } from './Aventura'

const PANTALLA: Record<string, (p: P) => { hero: React.ReactNode; more?: React.ReactNode }> = {
  ejercicio: Ejercicio, meditar: Meditar, camila: Camila, decision: Decision, agua: Agua, comer: Comer, skincare: Skincare,
  frances: Frances, libros: Libros, diario: Diario, gracias: Gracias, terapia: Terapia, gastos: Gastos, ukelele: Ukelele,
}
export default function Habitos({ onKiara }: { onKiara: () => void }) {
  const d = useData()
  const t = today()
  const [prefs] = usePrefs()
  useRows('card')
  const notes = useRows<Note>('note').map((n) => n.data)
  const list = Object.entries(d.habits).filter(([id]) => PANTALLA[id]).sort(([, a], [, b]) => a.order - b.order)
  const hallados = list.filter(([id]) => nivel(dias(d, id, t))).length
  return (
    <div className="px-5 pb-36">
      <Brand />
      <div className="flex h-[72px] items-end justify-between">
        <h1 className="st pb-1 font-display text-[32px] leading-tight ">Hábitos</h1>
        <Kiara h={72} onClick={onKiara} label="Kiara. Tócala; para hablar con Claude usa el botón que aparece" />
      </div>
      <Link {...st(1)} to="/aventura" className="st mt-3 flex items-center gap-4 rounded-[24px] border-b-[6px] border-[var(--accent-edge)] bg-band p-3 pr-4 text-[var(--band-ink)]">
        <MiniMapa d={d} className="w-[74px] shrink-0 rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[20px] leading-tight">{REGIONES[region(t)]?.[0] ?? 'Tu mapa'}</span>
          <span className="mt-1 block text-[15px] text-[var(--band-mute)]">
            {hallados} de 14 objetos, {destapadas(d, t)} {destapadas(d, t) === 1 ? 'casilla' : 'casillas'}
          </span>
        </span>
        <span aria-hidden="true">›</span>
      </Link>
      <Link to="/planes" className="sheet mt-3 flex min-h-[68px] items-center justify-between gap-3 px-4">
        <span>
          <span className="block font-display text-[21px] leading-tight">Mis planes</span>
          <span className="text-[15px] text-ink2">Cuándo y qué primero, en cada hábito</span>
        </span>
        <span aria-hidden="true">›</span>
      </Link>
      <h2 className="mt-6 mb-2 font-display text-[23px]">Tu plan</h2>
      <div className="grid grid-flow-dense grid-cols-2 gap-3 lg:grid-cols-4">{list.filter(([, h]) => h.plan).map(([id], i) => <Tarjeta key={id} id={id} d={d} date={t} i={i} />)}</div>
      <h2 className="mt-6 mb-2 font-display text-[23px]">Los demás</h2>
      <div className="grid grid-flow-dense grid-cols-2 gap-3 lg:grid-cols-4">{list.filter(([, h]) => !h.plan).map(([id], i) => <Tarjeta key={id} id={id} d={d} date={t} i={i + 4} />)}</div>
      <Link to="/anio" className="sheet mt-6 flex items-center justify-between gap-3 p-4">
        <span>
          <span className="block font-display text-[19px]">Un año de pasos chicos</span>
          <span className="text-[15px] text-mute">En qué se convierte lo que haces diario</span>
        </span>
        <span aria-hidden="true">›</span>
      </Link>
    </div>
  )
}

function Propia({ children, ...p }: P & { children: React.ReactNode; siguiente?: React.ReactNode }) {
  const { hero, more } = PANTALLA[p.id](p)
  return (
    <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
      <section {...st(1)} className="st rounded-[26px] border-2 border-b-[5px] border-[var(--h-line)] bg-[var(--h-tint)] p-4 lg:p-6">
        {hero}
      </section>
      <div {...st(2)} className="st space-y-3">
        {p.siguiente}
        {/* En Mi decisión, Comer y Terapia lo suyo va antes que el plan */}
        {SIN_PRESION.includes(p.id) && more}
        {p.isToday && <PlanHabito d={p.d} id={p.id} />}
        {!SIN_PRESION.includes(p.id) && more}
        {children}
      </div>
    </div>
  )
}

export function HabitoDetalle({ onKiara }: { onKiara: () => void }) {
  const { id = '' } = useParams()
  const d = useData()
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const [all, setAll] = useState(false)
  const t = today()
  const pedida = sp.get('d') ?? ''
  const date = /^\d{4}-\d{2}-\d{2}$/.test(pedida) && pedida <= t ? pedida : t
  const h = d.habits[id]
  const f = useFila(d, date, useHora())
  if (!h || !PANTALLA[id])
    return (
      <div className="px-5">
        <Brand />
        <p className="mt-6">Ese hábito no existe.</p>
        <Link to="/habitos" className="text-accent underline underline-offset-4">
          Ver mis hábitos
        </Link>
      </div>
    )
  const ev = d.events.find((e) => e.habit === id && e.date === date)
  const day = date === t ? 'hoy' : fecha(date, { weekday: 'long', day: 'numeric' })
  const set: P['set'] = (v, detail) => {
    const was = ev
    setDay(id, date, v, 'Hábitos', detail ? { detail } : {})
    if (v !== null) kiara.look()
    toast(v === null ? `${h.name}: deshecho` : `${h.name}: registrado`, () => setDay(id, date, was?.value ?? null, 'Hábitos', was?.detail ? { detail: was.detail } : {}))
  }
  const history = d.eventRows.filter((e) => e.data.habit === id).sort((a, b) => b.data.date.localeCompare(a.data.date) || b.data.at.localeCompare(a.data.at))
  const w30 = windowOf(d, id, range(addDays(t, -29), t), t)
  const libres = ['decision', 'comer', 'terapia', 'gastos'].includes(id) ? null : gracia(d, id, t)
  const n = dias(d, id, t)
  const lv = nivel(n)
  const nx = siguiente(n)
  const VAL: Record<string, string> = { '1': 'hecho', minima: 'versión mínima', parcial: 'una rutina', en_rango: 'en rango', fuera: 'fuera de rango', mantuve: 'mantuve', episodio: 'hubo episodio' }
  const sigue = f.turnos.find((x) => x.ya && x.habit !== id)
  return (
    <div className="hab pb-40" style={color(h.color)}>
      <header className="-mt-[env(safe-area-inset-top)] rounded-b-[30px] border-b-[7px] border-[var(--h-edge)] bg-[var(--h-fill)] px-5 pt-[env(safe-area-inset-top)] pb-3 text-white lg:mx-5 lg:mt-3 lg:rounded-[30px]">
        <div className="flex items-center justify-between">
          <button onClick={() => nav('/habitos')} className="flex min-h-11 items-center pr-4 font-medium">
            ‹ Hábitos
          </button>
          <Brand />
        </div>
        <div className="flex h-[74px] items-end justify-between">
          <h1 className="st pb-1 font-display text-[36px] leading-none">{h.name}</h1>
          <Kiara h={76} onClick={onKiara} label="Kiara. Tócala; para hablar con Claude usa el botón que aparece" />
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1.5" role="group" aria-label="Últimos siete días">
          {range(addDays(t, -6), t).map((x) => {
            const s = status(d, id, x, t)
            const si = s === 'cumplido' || s === 'parcial'
            return (
              <button key={x} aria-pressed={x === date} aria-label={`${fecha(x, { weekday: 'long', day: 'numeric' })}: ${s.replace('_', ' ')}`} onClick={() => setSp(x === t ? {} : { d: x }, { replace: true })} className={`flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-[15px] text-[13px] font-medium ${x === date ? 'bg-black/25' : ''}`}>
                {fecha(x, { weekday: 'narrow' })}
                <i className={`grid size-6 place-items-center rounded-full border-[2.5px] [&_svg]:size-3.5 [&_svg]:fill-none [&_svg]:stroke-[#2c3a4b] [&_svg]:stroke-[4] ${si ? 'border-transparent' : s === 'descanso' || s === 'no_programado' ? 'border-white/25' : 'border-white/60'}`} style={{ background: s === 'cumplido' ? 'var(--sol)' : s === 'parcial' ? 'linear-gradient(90deg,var(--sol) 50%,rgb(255 255 255/.3) 50%)' : undefined }}>{s === 'cumplido' && <Check />}</i>
              </button>
            )
          })}
        </div>
      </header>
      <div className="space-y-3 px-5 pt-3">
      <Propia key={id + date} id={id} h={h} d={d} date={date} isToday={date === t} day={day} ev={ev} set={set} siguiente={ev && date === t && sigue && (id !== 'agua' || status(d, id, date, t) === 'cumplido') ? (
        <Link to={`/habitos/${sigue.habit}`} className="hab h-big flex items-center justify-center !min-h-14 text-[18px]" style={color(d.habits[sigue.habit].color)}>
          Listo. Sigue {d.habits[sigue.habit].name}
        </Link>
      ) : null}>

      <section className="sheet flex items-center gap-4 p-4">
        <Objeto id={id} nivel={lv} className="size-[68px] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[19px] leading-tight">{lv ? OBJETOS[id].name : 'Algo por hallar'}</p>
          <p className="text-[14px] text-mute">
            {NOMBRE_NIVEL[lv]}. {nx ? `${nx - n === 1 ? 'Falta 1 día' : `Faltan ${nx - n} días`} para ${lv ? 'mejorarlo' : 'hallarlo'}` : `${n} días`}
          </p>
          {nx && (
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--h-tint)]">
              <i className="grow block h-full rounded-full bg-[var(--h-fill)]" style={{ width: `${(n / nx) * 100}%` }} />
            </div>
          )}
        </div>
      </section>
      {libres !== null && (
        <section className="sheet p-4">
          <p>
            <span className="font-display text-[19px]">{libres === 0 ? 'Días de gracia' : libres === 1 ? 'Un día de gracia' : `${libres} días de gracia`}</span>
          </p>
          <p className="text-[14px] text-mute">{libres ? 'Cada siete cumplidos te ganan uno. Úsalo sin dar explicaciones.' : 'Siete cumplidos te ganan uno para faltar tranquilo.'} Llevas {w30.cumplidas} en 30 días</p>
        </section>
      )}

      <details className="sheet px-4">
        <summary className="flex min-h-14 cursor-pointer items-center font-display text-[19px]">Mi razón</summary>
        <div className="space-y-3 pb-4">
          <Txt label="Esto me importa porque…" rows={2} value={h.why} onSave={(v) => updateHabit(id, { why: v })} />
          <Txt label="Señal de que está aportando" rows={2} value={h.signal} onSave={(v) => updateHabit(id, { signal: v })} />
          <div className="grid grid-cols-2 gap-2">
            <button className="h-pick" aria-pressed={h.plan} onClick={() => updateHabit(id, { plan: !h.plan })}>
              {h.plan ? 'En tu plan' : 'Poner en mi plan'}
            </button>
            <button className="h-pick" aria-pressed={h.status === 'pausa'} onClick={() => updateHabit(id, { status: h.status === 'pausa' ? 'activa' : 'pausa' })}>
              {h.status === 'pausa' ? 'Reactivar' : 'Pausar'}
            </button>
          </div>
        </div>
      </details>
      <details className="sheet px-4">
        <summary className="flex min-h-14 cursor-pointer items-center font-display text-[19px]">Registros</summary>
        <ul className="pb-3 text-[15px]">
          {(all ? history : history.slice(0, 10)).map((e) => (
            <li key={e.id} className="flex min-h-11 items-center justify-between gap-2 border-b border-line last:border-0">
              <span>
                {fecha(e.data.date)}, {VAL[String(e.data.value)] ?? e.data.value}
                {e.data.unit ? ` ${e.data.unit}` : ''}
              </span>
              <button className="min-h-11 px-2 text-mute" onClick={() => removeEvent(e.id)}>
                Quitar
              </button>
            </li>
          ))}
          {!history.length && <li className="pb-2 text-mute">Todavía no hay registros</li>}
          {!all && history.length > 10 && (
            <li>
              <button className="min-h-11 text-accent underline underline-offset-4" onClick={() => setAll(true)}>
                Ver los {history.length}
              </button>
            </li>
          )}
        </ul>
      </details>
      </Propia>
      </div>
    </div>
  )
}
