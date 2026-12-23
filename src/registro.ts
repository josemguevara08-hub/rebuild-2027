// Lleva a su lugar lo que escribes en la caja. Cada función devuelve cómo deshacerlo.
import { SKIN, addNote, addTake, avanzaLibro, conDeshacer, dropNote, libro, patchDay, putItem, removeEvent, removeItem, setSkin, setSueno, turnos, type AppData, type Note } from './data'
import { boolId, type Ev } from './domain'
import { allRows, read } from './store'
import type { Suelto } from './vaciar'

/** Cómo se lee cada cosa antes de guardarla. */
export function detalle(x: Suelto, bottle: number): string {
  const l = x.log
  if (!l) return ''
  const n = l.n ?? 0
  if (l.habit === 'agua') return `+${l.u === 'botella' ? n * bottle : l.u === 'vaso' ? n * 250 : n} ml`
  if (l.habit === 'sueno') return `${n} h anoche`
  if (l.habit === 'libros') return l.u === 'pag' ? `+${n} páginas` : l.u === 'hasta' ? `Página ${n}` : n ? `${n} min` : 'Leíste'
  if (l.habit === 'ejercicio') return l.u === 'min' ? `Caminata, ${n} min` : l.foco?.length ? l.foco.join(' y ') : 'Sesión'
  if (l.habit === 'gracias') return l.texto ?? ''
  if (l.habit === 'skincare') return l.half === 'am' ? 'Mañana' : l.half === 'pm' ? 'Noche' : 'Esta rutina'
  return n ? `${n} min` : 'Hecho'
}

export function aplica(x: Suelto, d: AppData, bottle: number): () => void {
  const l = x.log
  if (!l) {
    const id = crypto.randomUUID()
    putItem(id, { date: x.date, title: x.title, ...(x.time ? { time: x.time } : {}) })
    return () => removeItem(id)
  }
  const { date } = x
  const row: [string, string][] = [['event', boolId(l.habit, date)]]
  const min = l.u === 'min' && l.n ? { minutos: l.n } : {}
  switch (l.habit) {
    case 'agua': {
      const n = l.n ?? 1
      const id = addTake(Math.round(l.u === 'botella' ? n * bottle : l.u === 'vaso' ? n * 250 : n), date, 'Mi día')
      return () => removeEvent(id)
    }
    case 'sueno':
      return conDeshacer([['sueno', date]], () => setSueno(date, l.n ?? 0))
    case 'libros':
      if (l.u === 'pag' || l.u === 'hasta') return avanzaLibro(date, l.u === 'hasta' ? l.n! : libro().page + l.n!).undo
      return conDeshacer(row, () => patchDay('libros', date, min))
    case 'gracias': {
      const id = addNote({ habit: 'gracias', tag: 'papelito', text: l.texto ?? '', date })
      const undo = conDeshacer(row, () => patchDay('gracias', date, { cuantas: papelitos(date) }))
      return () => {
        undo()
        dropNote(id)
      }
    }
    case 'skincare': {
      const half = l.half ?? mitad()
      return conDeshacer(row, () => setSkin(date, half, { ...SKIN, ...read<typeof SKIN>('card', 'skincare') }[half]))
    }
    case 'ejercicio':
      // Una caminata no baja de nivel una sesión completa que ya estaba
      return conDeshacer(row, () => {
        const was = read<Ev>('event', row[0][1])
        if (l.u === 'min') patchDay('ejercicio', date, was ? {} : min, was?.value ?? 'minima')
        else patchDay('ejercicio', date, { foco: l.foco?.length ? l.foco : [turnos(d.events, date)[0][0]] }, 1)
      })
    default:
      return conDeshacer(row, () => patchDay(l.habit, date, min))
  }
}
export const mitad = () => (new Date().getHours() < 15 ? 'am' : 'pm') as 'am' | 'pm'
export const papelitos = (date: string) => allRows().filter((r) => r.kind === 'note' && !r.deleted && (r.data as Note).habit === 'gracias' && (r.data as Note).date === date).length
