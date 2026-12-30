// La tarjeta de cada hábito: dibujo con tu avance, color que sube y un botón que registra sin abrirla.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LIBRO, SKIN, addNote, addTake, conDeshacer, dropNote, patchDay, removeEvent, setDay, setSkin, skinDone, today, turnos, type AppData, type Note } from '../data'
import { addDays, boolId, dow, range } from '../domain'
import { abierta, leer, porCerrar } from '../eleccion'
import { ml, status } from '../metrics'
import { mitad, papelitos } from '../registro'
import { read, useRows } from '../store'
import { kiara } from '../Kiara'
import { toast } from '../toast'
import { usePrefs } from '../App'
import { L } from '../pages/MiDia'
import { arranca, color, fecha } from './comun'
import { CIELO } from './mente'
import { Vivo } from './objetos'

const LINEAS: Record<string, string> = { ejercicio: '¿Qué músculo toca?', meditar: 'Respira un rato', camila: 'Un gesto con ella', decision: 'Cierra el día', comer: 'Cierra tu plato', skincare: 'Mañana y noche', frances: 'Di una frase', libros: 'Cinco minutos', diario: 'Un toque basta', gracias: 'Echa un papelito', terapia: 'Prepara tu sesión', gastos: 'El ticket del domingo', ukelele: 'Afina y toca' }

/** Lo que necesita el dibujo de cada tarjeta, leído de tus registros. */
export function vivo(d: AppData, id: string, t: string, notes: Note[]) {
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
    const e = abierta(d.elecciones)
    line = e ? (porCerrar(e.data, t) ? '¿Te sirvió lo que elegiste?' : leer(e.data).length > 60 ? `${leer(e.data).slice(0, 58).trimEnd()}…` : leer(e.data)) : sem ? 'Revisión cerrada' : LINEAS[id]
    x.title = e ? (porCerrar(e.data, t) ? 'cerrar' : 'vigente') : undefined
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


type Accion = { label: string; play?: boolean; run: () => void }

export function Tarjeta({ id, d, date, i = 0 }: { id: string; d: AppData; date: string; i?: number }) {
  const nav = useNavigate()
  const [prefs] = usePrefs()
  useRows('card')
  const notes = useRows<Note>('note').map((n) => n.data)
  const [txt, setTxt] = useState('')
  const h = d.habits[id]
  const s = vivo(d, id, date, notes)
  const isToday = date === today()
  const ev = d.events.find((e) => e.habit === id && e.date === date)
  const to = `/habitos/${id}${isToday ? '' : `?d=${date}`}`
  const row: [string, string][] = [['event', boolId(id, date)]]
  const hecho = (fn: () => void, text = `${h.name}: registrado`) => {
    const undo = conDeshacer(row, fn)
    kiara.look()
    toast(text, undo)
  }
  const corre = (key: string, dur: number) => () => {
    arranca(key, dur)
    nav(to)
  }

  // Qué hace el botón de cada tarjeta. Sin acción, la tarjeta ya quedó.
  const acciones = (): Accion[] => {
    const si = (label: string, detail?: Record<string, unknown>) => ({ label, run: () => hecho(() => (detail ? patchDay(id, date, detail) : setDay(id, date, 1, 'Tarjeta'))) })
    switch (id) {
      case 'agua':
        return [
          {
            label: `+${prefs.bottle} ml`,
            run: () => {
              const e = addTake(prefs.bottle, date, 'Tarjeta')
              kiara.look()
              toast(`Agua +${prefs.bottle} ml`, () => removeEvent(e))
            },
          },
        ]
      case 'ejercicio': {
        const f = turnos(d.events, date)[0][0]
        return ev ? [] : [{ label: `Entrené ${f.toLowerCase()}`, run: () => hecho(() => patchDay(id, date, { foco: [f] }), `Ejercicio: ${f.toLowerCase()}. Ábrelo para la técnica`) }]
      }
      case 'meditar': {
        const m = read<{ min?: number }>('card', 'meditar')?.min ?? 3
        return ev ? [] : isToday ? [{ label: `${m} min`, play: true, run: corre('respirar', m * 60) }] : [si('Medité')]
      }
      case 'libros':
        return ev ? [] : isToday ? [{ label: 'Leer', play: true, run: corre('leer', 0) }] : [si('Leí')]
      case 'ukelele':
        return ev ? [] : isToday ? [{ label: 'Practicar', play: true, run: corre('ukelele', 0) }] : [si('Practiqué')]
      case 'camila':
        return ev ? [] : [si('La escuché', { gestos: ['escuchar'] })]
      case 'frances':
        return ev ? [] : [si('Hice mi lección')]
      case 'decision':
        return ev ? [] : [
          { label: 'Mantuve', run: () => hecho(() => setDay(id, date, 'mantuve', 'Tarjeta')) },
          { label: 'Hubo', run: () => hecho(() => setDay(id, date, 'episodio', 'Tarjeta')) },
        ]
      case 'skincare': {
        const c = { ...SKIN, ...read<typeof SKIN>('card', 'skincare') }
        const m = isToday ? mitad() : s.x.on.includes('am') ? 'pm' : 'am'
        return s.x.on.includes(m) ? [] : [{ label: m === 'am' ? 'Rutina de mañana' : 'Rutina de noche', run: () => hecho(() => setSkin(date, m, c[m])) }]
      }
      case 'comer':
        return s.x.hon ? [] : [{ label: 'Cerrar mi día', run: () => nav(to) }]
      case 'gastos':
        return s.x.title === 'cerrar' ? [{ label: 'Decirlo', run: () => nav(to) }] : s.x.on.length ? [] : [{ label: 'Ya vi mis números', run: () => nav(to) }]
      case 'terapia':
        return ev ? [] : [{ label: s.x.title ? 'Preparar' : 'Poner fecha', run: () => nav(to) }]
      default:
        return []
    }
  }
  const acc = h.status === 'pausa' ? [] : acciones()
  const ancha = id === 'diario' || id === 'gracias'
  const lleno = id === 'agua' ? s.x.v : id === 'ejercicio' ? s.x.n / 5 : id === 'skincare' ? s.x.on.length / 2 : id === 'comer' ? (s.x.hon ? 1 : ev ? 0.5 : 0) : id === 'gastos' ? (s.x.on.length ? 1 : 0) : ev ? 1 : 0
  const como = ev?.detail?.como as string | undefined
  return (
    <div className={`hab st relative isolate flex flex-col overflow-hidden rounded-[24px] border-2 border-b-[6px] border-[var(--h-line)] bg-[var(--h-tint)] ${ancha ? 'col-span-2' : ''} ${h.status === 'pausa' ? 'opacity-55' : ''}`} style={{ ...color(h.color), ['--i' as string]: Math.min(i, 8) }}>
      {/* El color sube con tu avance */}
      <svg viewBox="0 0 200 200" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" style={{ transform: `translateY(${100 - Math.min(1, lleno) * 100}%)`, transition: 'transform .9s var(--ease)' }}>
        <path d={lleno >= 1 ? 'M0 0H200V200H0Z' : 'M0 8Q50 -4 100 8T200 8V200H0Z'} fill="var(--h-line)" opacity={lleno > 0 ? 0.55 : 0} />
      </svg>
      <Link to={to} className={`flex flex-1 p-3.5 pb-2 ${ancha ? 'items-center gap-4' : 'flex-col'}`}>
        <span className={`grid place-items-center ${ancha ? 'w-16 shrink-0' : 'h-[76px]'}`}>
          <Vivo id={id} x={s.x} className={ancha ? 'h-14 w-full' : 'h-[72px] w-full'} />
        </span>
        <span className={ancha ? '' : 'mt-auto pt-2'}>
          <span className="block font-display text-[21px] leading-tight">{h.name}</span>
          <span className={`block text-[14px] leading-snug ${s.done ? 'font-medium text-[var(--h-ink)]' : 'text-ink2'}`}>{h.status === 'pausa' ? 'En pausa' : como ? `Hoy: ${como.toLowerCase()}`.replace('Hoy', isToday ? 'Hoy' : 'Ese día') : s.line}</span>
        </span>
      </Link>
      <div className="px-3 pb-3">
        {id === 'diario' && h.status !== 'pausa' ? (
          <div className="grid grid-cols-5 gap-1.5">
            {CIELO.map(([x, sky]) => (
              <button key={x} aria-pressed={como === x} onClick={() => hecho(() => (como === x && !ev?.detail?.pila && !read('note', `diario:${date}`) ? setDay(id, date, null, 'Tarjeta') : patchDay(id, date, { como: como === x ? undefined : x })), como === x ? 'Diario: deshecho' : `Diario: ${x.toLowerCase()}`)} className="h-pick !min-h-[60px] !rounded-[14px] !px-0.5 text-[13px] leading-tight">
                {sky}
                {x}
              </button>
            ))}
          </div>
        ) : id === 'gracias' && h.status !== 'pausa' ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!txt.trim()) return
              const n = addNote({ habit: id, tag: 'papelito', text: txt.trim(), date })
              const undo = conDeshacer(row, () => patchDay(id, date, { cuantas: papelitos(date) }))
              setTxt('')
              kiara.look()
              toast('Un papelito al frasco', () => {
                undo()
                dropNote(n)
              })
            }}
          >
            <input value={txt} onChange={(e) => setTxt(e.target.value)} aria-label="Agradecimiento" placeholder="Hoy agradezco…" className="field h-12 min-w-0 flex-1" />
            <button type="submit" className="h-big !min-h-12 !w-auto shrink-0 px-4">
              Al frasco
            </button>
          </form>
        ) : acc.length ? (
          <div className="flex gap-1.5">
            {acc.map((a, k) => (
              <button key={a.label} onClick={a.run} className={`${acc.length > 1 && k ? 'h-quiet' : acc.length > 1 ? 'h-quiet' : 'h-big'} flex !min-h-11 items-center justify-center gap-1.5 px-1 text-[15px] leading-tight`}>
                {a.play && (
                  <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
                    <path d="M2 1l9 5-9 5z" fill="currentColor" />
                  </svg>
                )}
                {a.label}
              </button>
            ))}
          </div>
        ) : (
          <Link to={to} className="flex min-h-11 items-center justify-center gap-1.5 rounded-[14px] text-[15px] font-medium text-[var(--h-ink)]">
            {h.status === 'pausa' ? 'Abrir' : id === 'skincare' && s.x.on.length < 2 ? '✓ Por ahora' : '✓ Listo'}
          </Link>
        )}
      </div>
    </div>
  )
}
