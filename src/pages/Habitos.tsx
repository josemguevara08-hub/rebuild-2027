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
import { Brand, st } from '../ui'
import { Txt, color, fecha, type P } from '../habitos/comun'
import { Agua, Comer, Ejercicio, Skincare } from '../habitos/cuerpo'
import { Decision, Diario, Gracias, Meditar, Terapia } from '../habitos/mente'
import { Camila, Frances, Gastos, LIBRO, Libros, Ukelele } from '../habitos/oficio'
import { Objeto, Vivo } from '../habitos/objetos'
import { MiniMapa } from './Aventura'
import { L } from './MiDia'

const PANTALLA: Record<string, (p: P) => { hero: React.ReactNode; more?: React.ReactNode }> = {
  ejercicio: Ejercicio, meditar: Meditar, camila: Camila, decision: Decision, agua: Agua, comer: Comer, skincare: Skincare,
  frances: Frances, libros: Libros, diario: Diario, gracias: Gracias, terapia: Terapia, gastos: Gastos, ukelele: Ukelele,
}
const LINEAS: Record<string, string> = { ejercicio: '¿Qué músculo toca?', meditar: 'Respira un rato', camila: 'Un gesto con ella', decision: 'Cierra el día', comer: 'Cierra tu plato', skincare: 'Mañana y noche', frances: 'Di una frase', libros: 'Cinco minutos', diario: 'Un toque basta', gracias: 'Echa un papelito', terapia: 'Prepara tu sesión', gastos: 'El ticket del domingo', ukelele: 'Afina y toca' }

/** Lo que necesita el dibujo de cada tarjeta, leído de tus registros. */
function vivo(d: AppData, id: string, t: string, notes: Note[]) {
  const ev = d.events.find((e) => e.habit === id && e.date === t)
  const lun = addDays(t, -dow(t))
  const sem = new Set(d.events.filter((e) => e.habit === id && e.date >= lun).map((e) => e.date)).size
  const card = <T,>(def: T) => ({ ...def, ...read<Partial<T>>('card', id) }) as T
  const x = { n: ev ? 1 : 0, v: 0, on: [] as string[], title: undefined as string | undefined, rango: undefined as string | undefined, hon: undefined as string | undefined }
  let line = ev ? 'Hecho hoy' : LINEAS[id]
  if (id === 'ejercicio') {
    x.n = Math.min(5, sem)
    line = `${sem} de 5 esta semana`
  } else if (id === 'agua') {
    x.v = ml(d.events, t) / 3500
    line = `${L(ml(d.events, t))} de 3.5 L`
  } else if (id === 'camila') {
    x.on = (ev?.detail?.gestos as string[]) ?? []
  } else if (id === 'comer') {
    x.rango = ev ? String(ev.value) : undefined
    x.hon = ev?.detail?.honestidad as string | undefined
    if (ev) line = x.hon ? 'Día cerrado' : 'Falta una pregunta'
  } else if (id === 'decision') {
    x.on = range(addDays(t, -29), t).map((q) => status(d, id, q, t))
    if (ev) line = 'Día cerrado'
  } else if (id === 'skincare') {
    const c = card(SKIN)
    x.on = (['am', 'pm'] as const).filter((k) => c[k].length && c[k].every((p) => skinDone(ev, k, c[k]).includes(p)))
    line = x.on.length === 2 ? 'Mañana y noche listas' : x.on.includes('am') ? 'Falta la noche' : x.on.includes('pm') ? 'Noche lista' : LINEAS[id]
  } else if (id === 'libros') {
    const c = card(LIBRO)
    x.v = c.page / c.total
    x.title = c.title
    line = `Página ${c.page} de ${c.total}`
  } else if (id === 'gracias') {
    x.n = notes.filter((n) => n.habit === id).length
    const h = notes.filter((n) => n.habit === id && n.date === t).length
    if (h) line = h === 1 ? 'Un papelito hoy' : `${h} papelitos hoy`
  } else if (id === 'gastos') {
    x.on = sem ? ['Abrí Buddy', 'Capturé lo que faltaba', 'Vi en qué se fue más', 'Pensé la semana que viene'] : []
    if (sem) line = 'Semana cerrada'
  } else if (id === 'terapia') {
    const c = card({ next: '' })
    if (c.next >= t) {
      x.title = String(Number(c.next.slice(8)))
      line = c.next === t ? 'Es hoy' : fecha(c.next, { weekday: 'long', day: 'numeric', month: 'short' })
    }
  } else if (id === 'ukelele') {
    x.n = sem
    line = card({ cancion: '' }).cancion || `${sem} de 2 esta semana`
  }
  return { x, line, done: !!ev }
}

export default function Habitos() {
  const d = useData()
  const t = today()
  const [prefs] = usePrefs()
  useRows('card')
  const notes = useRows<Note>('note').map((n) => n.data)
  const list = Object.entries(d.habits).filter(([id]) => PANTALLA[id]).sort(([, a], [, b]) => a.order - b.order)
  const hallados = list.filter(([id]) => nivel(dias(d, id, t))).length
  const tarjeta = ([id, h]: (typeof list)[number], i: number) => {
    const s = vivo(d, id, t, notes)
    return (
      <div key={id} className={`hab st relative rounded-[20px] bg-[var(--h-tint)] ${h.status === 'pausa' ? 'opacity-55' : ''}`} style={{ ...color(h.color), ['--i' as string]: Math.min(i, 8) }}>
        <Link to={`/habitos/${id}`} className="flex h-full min-h-[176px] flex-col p-3.5 transition-transform active:scale-[.98]">
          <span className="grid h-[82px] place-items-center">
            <Vivo id={id} x={s.x} />
          </span>
          <span className="mt-auto pt-2 font-display text-[18px] leading-tight">{h.name}</span>
          <span className={`text-[14px] leading-snug ${s.done ? 'font-medium text-[var(--h-ink)]' : 'text-ink2'}`}>{h.status === 'pausa' ? 'En pausa' : s.line}</span>
          {id === 'agua' && <span className="h-11" />}
        </Link>
        {id === 'agua' && (
          <button
            className="h-big absolute inset-x-3 bottom-3 !min-h-11 !w-auto text-[15px]"
            onClick={() => {
              const e = addTake(prefs.bottle, t, 'Hábitos')
              kiara.look()
              toast(`Agua +${prefs.bottle} ml`, () => removeEvent(e))
            }}
          >
            +{prefs.bottle} ml
          </button>
        )}
      </div>
    )
  }
  return (
    <div className="px-5 pb-36">
      <Brand />
      <h1 {...st(0)} className="st font-display text-[32px] leading-tight tracking-[-0.02em]">
        Hábitos
      </h1>
      <Link {...st(1)} to="/aventura" className="st mt-3 flex items-center gap-4 rounded-[20px] bg-band p-3 pr-4 text-[var(--band-ink)]">
        <MiniMapa d={d} className="w-[74px] shrink-0 rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[20px] leading-tight">{REGIONES[region(t)]?.[0] ?? 'Tu mapa'}</span>
          <span className="mt-1 block text-[15px] text-[var(--band-mute)]">
            {hallados} de 14 objetos, {destapadas(d, t)} {destapadas(d, t) === 1 ? 'casilla' : 'casillas'}
          </span>
        </span>
        <span aria-hidden="true">›</span>
      </Link>
      <h2 className="mt-6 mb-2 font-medium">Tu plan</h2>
      <div className="grid grid-cols-2 gap-3">{list.filter(([, h]) => h.plan).map(tarjeta)}</div>
      <h2 className="mt-6 mb-2 font-medium">Los demás</h2>
      <div className="grid grid-cols-2 gap-3">{list.filter(([, h]) => !h.plan).map((x, i) => tarjeta(x, i + 4))}</div>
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

function Propia(p: P) {
  const { hero, more } = PANTALLA[p.id](p)
  return (
    <>
      <section {...st(1)} className="st rounded-[24px] bg-[var(--h-tint)] p-4">
        {hero}
      </section>
      {more && <div {...st(2)} className="st space-y-3">{more}</div>}
    </>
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
  return (
    <div className="hab space-y-3 px-5 pb-40" style={color(h.color)}>
      <div className="flex items-center justify-between">
        <button onClick={() => nav('/habitos')} className="flex min-h-11 items-center pr-4 text-ink2">
          ‹ Hábitos
        </button>
        <Brand />
      </div>
      <div className="flex h-[76px] items-end justify-between">
        <h1 className="st pb-1 font-display text-[32px] leading-tight tracking-[-0.02em]">{h.name}</h1>
        {/* Aquí Kiara se sienta junto al título: abajo taparía los botones */}
        <Kiara h={76} onClick={onKiara} label="Kiara. Tócala; para hablar con Claude usa el botón que aparece" />
      </div>
      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Últimos siete días">
        {range(addDays(t, -6), t).map((x) => {
          const s = status(d, id, x, t)
          return (
            <button key={x} aria-pressed={x === date} aria-label={`${fecha(x, { weekday: 'long', day: 'numeric' })}: ${s.replace('_', ' ')}`} onClick={() => setSp(x === t ? {} : { d: x }, { replace: true })} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[13px] ${x === date ? 'bg-[var(--h-tint)] font-medium' : 'text-mute'}`}>
              {fecha(x, { weekday: 'narrow' })}
              <i className="size-4 rounded-full border-[1.5px]" style={{ borderColor: s === 'descanso' || s === 'no_programado' || s === 'sin_registro' ? 'var(--line)' : 'var(--h-mark)', background: s === 'cumplido' ? 'var(--h-mark)' : s === 'parcial' ? 'linear-gradient(90deg,var(--h-mark) 50%,transparent 50%)' : undefined }} />
            </button>
          )
        })}
      </div>
      <Propia key={id + date} id={id} h={h} d={d} date={date} isToday={date === t} day={day} ev={ev} set={set} />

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
        <summary className="flex min-h-14 cursor-pointer items-center font-display text-[19px]">Mi razón y mi día difícil</summary>
        <div className="space-y-3 pb-4">
          <Txt label="Esto me importa porque…" rows={2} value={h.why} onSave={(v) => updateHabit(id, { why: v })} />
          <Txt label="Versión para un día difícil" rows={2} value={h.min} onSave={(v) => updateHabit(id, { min: v })} />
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
    </div>
  )
}
