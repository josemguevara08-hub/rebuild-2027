// Todas las métricas viven aquí, como funciones puras: mismos datos, mismo resultado.
// Mi día, Hábitos, Calendario y Analíticos llaman a estas funciones, así no se contradicen.
import { dow, type Ev, type HabitDef, type Schedule } from './domain'

export type Status = 'cumplido' | 'parcial' | 'omitido' | 'sin_registro' | 'descanso' | 'no_programado' | 'pendiente'
export type Data = { habits: Record<string, HabitDef>; schedules: Schedule[]; events: Ev[] }

export const scheduleOn = (schedules: Schedule[], habit: string, date: string) =>
  schedules.find((s) => s.habit === habit && s.from <= date && (!s.to || date <= s.to))
export const isScheduled = (schedules: Schedule[], habit: string, date: string) => {
  const s = scheduleOn(schedules, habit, date)
  return !!s && s.days.includes(dow(date))
}
export const eventsOf = (events: Ev[], habit: string, date: string) => events.filter((e) => e.habit === habit && e.date === date)
/** Un día está capturado si tiene al menos un registro de cualquier hábito. */
export const captured = (events: Ev[], date: string) => events.some((e) => e.date === date)
/** Mililitros del día. Los vasos antiguos no se convierten porque no consta su tamaño. */
export const ml = (events: Ev[], date: string) =>
  eventsOf(events, 'agua', date)
    .filter((e) => e.unit === 'ml')
    .reduce((a, e) => a + Number(e.value), 0)

export function status(d: Data, habit: string, date: string, today: string): Status {
  const def = d.habits[habit]
  const evs = eventsOf(d.events, habit, date)
  if (evs.length) {
    if (def?.goal.kind === 'sum') return ml(d.events, date) >= def.goal.target ? 'cumplido' : 'parcial'
    if (habit === 'decision') return evs[0].value === 'mantuve' ? 'cumplido' : 'parcial'
    if (habit === 'comer') return evs[0].value === 'en_rango' ? 'cumplido' : 'parcial'
    if (evs[0].value === 'parcial') return 'parcial' // por ejemplo, skincare con solo una de sus dos rutinas
    return 'cumplido' // incluye la versión mínima del ejercicio
  }
  const s = scheduleOn(d.schedules, habit, date)
  if (!s) return 'no_programado'
  if (!s.days.includes(dow(date))) return 'descanso'
  if (date >= today) return 'pendiente'
  return captured(d.events, date) ? 'omitido' : 'sin_registro'
}

export type Window = { programadas: number; cumplidas: number; parciales: number; omitidas: number; sin_registro: number; pendientes: number }
/** Ventana de días para un hábito: oportunidades programadas y qué pasó con cada una. */
export function windowOf(d: Data, habit: string, dates: string[], today: string): Window {
  const w: Window = { programadas: 0, cumplidas: 0, parciales: 0, omitidas: 0, sin_registro: 0, pendientes: 0 }
  for (const date of dates) {
    const st = status(d, habit, date, today)
    const sched = isScheduled(d.schedules, habit, date)
    if (sched) w.programadas++
    if (st === 'cumplido') w.cumplidas++
    else if (st === 'parcial') w.parciales++
    else if (st === 'omitido') w.omitidas++
    else if (st === 'sin_registro') w.sin_registro++
    else if (st === 'pendiente') w.pendientes++
  }
  return w
}
/** Cobertura: días con al menos una captura, aparte de los resultados. */
export const coverage = (events: Ev[], dates: string[]) => dates.filter((x) => captured(events, x)).length

/** Hábitos que cumplieron su meta en la fecha, en orden de prioridad: primero el plan. */
export function metOn(d: Data, date: string, today: string) {
  return Object.entries(d.habits)
    .filter(([id]) => status(d, id, date, today) === 'cumplido')
    .sort(([, a], [, b]) => Number(b.plan) - Number(a.plan) || a.order - b.order)
    .map(([id]) => id)
}

/** Avance del plan del día: cuántos hábitos del plan programados ya tienen registro. */
export function planProgress(d: Data, date: string) {
  const plan = Object.entries(d.habits).filter(([id, h]) => h.plan && h.status === 'activa' && isScheduled(d.schedules, id, date))
  const done = plan.filter(([id]) => eventsOf(d.events, id, date).length > 0).length
  return { done, total: plan.length }
}
