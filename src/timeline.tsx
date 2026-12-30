// La línea de tiempo de Mi día: hábitos programados y pendientes libres, cosidos por el hilo.
import { Link } from 'react-router-dom'
import { SKIN, removeItem, putItem, setDay, setSkin, skinDone, type AppData, type Half } from './data'
import { read } from './store'
import { dow } from './domain'
import { delDia, leer } from './eleccion'
import { scheduleOn, status } from './metrics'
import { kiara } from './Kiara'
import { toast } from './toast'
import { Check, Dot } from './ui'

export type Entry =
  | { kind: 'habit'; time: string; habit: string; half?: Half }
  | { kind: 'item'; time: string; id: string; title: string; done: boolean; top?: boolean }
  | { kind: 'eleccion'; time: string; id: string; title: string; done: boolean }
  | { kind: 'home'; time: string }

/** Lo programado para la fecha, más los pendientes libres, en orden de hora. */
export function entriesFor(d: AppData, date: string, isToday: boolean): Entry[] {
  const out: Entry[] = []
  for (const [id, h] of Object.entries(d.habits)) {
    if (h.status !== 'activa' || h.goal.kind === 'sum') continue
    const s = scheduleOn(d.schedules, id, date)
    if (!s || !s.time || !s.days.includes(dow(date))) continue
    if (id === 'skincare') out.push({ kind: 'habit', time: s.time, habit: id, half: 'am' }, { kind: 'habit', time: '22:30', habit: id, half: 'pm' })
    else out.push({ kind: 'habit', time: s.time, habit: id })
  }
  for (const it of d.items) if (it.data.date === date) out.push({ kind: 'item', time: it.data.time ?? '', id: it.id, title: it.data.title, done: !!it.data.done, top: !!it.data.top })
  for (const x of delDia(d.elecciones, date)) out.push({ kind: 'eleccion', time: x.data.hora, id: x.id, title: leer(x.data), done: !!x.data.respuestas?.[date] })
  if (isToday) out.push({ kind: 'home', time: '20:15' })
  return out.sort((a, b) => a.time.localeCompare(b.time))
}
export const part = (t: string) => (!t ? 'Sin hora' : t < '12:00' ? 'Mañana' : t < '19:00' ? 'Tarde' : 'Noche')
const hm = (t: string) => {
  if (!t) return 'Libre'
  const [h, m] = t.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}`
}

const SUB: Record<string, string> = {
  skincare: 'Rutina de mañana',
  frances: 'Una lección en Duolingo',
  meditar: 'Headspace. Mínima: sesión corta',
  comer: 'Dentro de tu rango, con honestidad',
  ejercicio: 'Mínima: caminar 15 minutos',
  camila: 'Mínima: escucharla sin el cel',
  gracias: 'Varias cosas pequeñas',
  decision: 'Mi decisión, un toque',
  ukelele: 'La canción que practicas',
  gastos: 'Revisar la semana en Buddy',
}

export function Row({ e, d, date, today }: { e: Entry; d: AppData; date: string; today: string }) {
  const time = <span className="pr-1 text-right text-[14px] font-medium text-mute">{hm(e.time)}</span>
  const grid = 'grid min-h-[60px] grid-cols-[3.6em_44px_minmax(0,1fr)_auto] items-center gap-x-2'
  if (e.kind === 'eleccion') return null
  if (e.kind === 'home')
    return (
      <Link to="/noche" className={grid}>
        {time}
        <span className="knot free" aria-hidden="true">
          <span />
        </span>
        <span>
          <span className="block font-medium">Llegué a casa</span>
          <span className="block text-[14px] text-mute">La noche la arrancas tú</span>
        </span>
        <span className="text-mute">›</span>
      </Link>
    )
  if (e.kind === 'item')
    return (
      <div className={grid}>
        {time}
        <button
          className="knot free"
          data-on={e.done || undefined}
          aria-pressed={e.done}
          aria-label={`${e.title}: ${e.done ? 'hecho' : 'marcar como hecho'}`}
          onClick={() => {
            const it = d.items.find((x) => x.id === e.id)
            if (it) putItem(e.id, { ...it.data, done: !e.done })
          }}
        >
          <span style={e.done ? { borderStyle: 'solid', borderColor: 'var(--accent)' } : undefined}>
            <Check />
          </span>
        </button>
        <span>
          <span className="block font-medium">{e.title}</span>
          <span className="block text-[14px] text-mute">Pendiente</span>
        </span>
        <button className="min-h-11 px-2 text-[14px] text-mute" aria-label={`Quitar ${e.title}`} onClick={() => removeItem(e.id)}>
          Quitar
        </button>
      </div>
    )
  const h = d.habits[e.habit]
  const st = status(d, e.habit, date, today)
  const ev = d.events.find((x) => x.habit === e.habit && x.date === date)
  const name = (
    <Link to={`/habitos/${e.habit}${date === today ? '' : `?d=${date}`}`} className="block py-1">
      <span className="flex items-center gap-2 font-medium">
        <Dot color={h.color} />
        {e.habit === 'decision' ? 'Cierre del día' : h.name}
        {h.plan && <span className="sr-only">(parte de tu plan)</span>}
      </span>
      <span className="block text-[14px] text-mute">{e.half === 'pm' ? 'Rutina de noche' : (SUB[e.habit] ?? h.measure)}</span>
    </Link>
  )
  if (e.habit === 'decision')
    return (
      <div className={grid}>
        {time}
        <span className="knot" data-on={st === 'cumplido' || undefined} data-half={st === 'parcial' || undefined} aria-hidden="true">
          <span>
            <Check />
          </span>
        </span>
        {name}
        <span className="flex gap-1">
          {(['mantuve', 'episodio'] as const).map((v) => (
            <button
              key={v}
              aria-pressed={ev?.value === v}
              onClick={() => {
                const was = ev?.value
                setDay('decision', date, was === v ? null : v, 'Mi día')
                if (was !== v) kiara.look()
                toast(was === v ? 'Cierre deshecho' : v === 'mantuve' ? 'Mantuviste tu decisión' : 'Registrado', () => setDay('decision', date, was ?? null, 'Mi día'))
              }}
              className={`tab min-h-10 px-2.5 text-[14px] ${ev?.value === v ? 'border-accent bg-accent text-[var(--on-accent)]' : 'bg-card'}`}
            >
              {v === 'mantuve' ? 'Mantuve' : 'Hubo'}
            </button>
          ))}
        </span>
      </div>
    )
  if (e.habit === 'comer')
    return (
      <div className={grid}>
        {time}
        <span className="knot" data-on={st === 'cumplido' || undefined} data-half={st === 'parcial' || undefined} aria-hidden="true">
          <span>
            <Check />
          </span>
        </span>
        {name}
        <span className="text-mute">›</span>
      </div>
    )
  const pasos = e.half ? { ...SKIN, ...read<typeof SKIN>('card', 'skincare') }[e.half] : []
  const on = e.half ? pasos.length > 0 && pasos.every((x) => skinDone(ev, e.half!, pasos).includes(x)) : !!ev
  const mark = (v: boolean) => (e.half ? setSkin(date, e.half, v ? pasos : []) : v ? setDay(e.habit, date, 1, 'Mi día') : setDay(e.habit, date, null, 'Mi día'))
  const undo = () => (e.half ? mark(on) : setDay(e.habit, date, on ? ev!.value : null, 'Mi día', on && ev!.detail ? { detail: ev!.detail } : {}))
  return (
    <div className={grid}>
      {time}
      <button
        className="knot"
        data-on={on || undefined}
        aria-pressed={on}
        aria-label={`${h.name}: ${on ? 'hecho, toca para deshacer' : 'marcar como hecho'}`}
        onClick={() => {
          mark(!on)
          if (!on) kiara.look()
          toast(on ? `${h.name}: deshecho` : `${h.name}: hecho`, undo)
        }}
      >
        <span>
          <Check />
        </span>
      </button>
      {name}
      <span />
    </div>
  )
}
