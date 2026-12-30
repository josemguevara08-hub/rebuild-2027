// Puente entre el almacén y el modelo v2: lee definiciones, programación y eventos, y ofrece las acciones.
import { useMemo } from 'react'
import { DEFAULT_HABITS, DEFAULT_SCHEDULES, boolId, iso, type Ev, type HabitDef, type Item, type Schedule } from './domain'
import { migrateRows, SCHEMA } from './migrate'
import type { Data } from './metrics'
import { scheduleOn } from './metrics'
import type { Eleccion, Fila } from './eleccion'
import type { Ajuste, Motivo, Plan, Salto } from './metodo'
import { allRows, has, put, putMany, read, remove, useDoc, useRows, useStore } from './store'

export const today = () => iso(new Date())
const nowStamp = () => new Date().toISOString()

/** Corre una sola vez por versión: respaldo, migración y valores por defecto. */
export function bootstrap() {
  const meta = read<{ schema: number }>('meta', 'schema')
  if (meta && meta.schema >= SCHEMA) return
  try {
    if (!localStorage.getItem('rebuild.backup.pre-v2')) localStorage.setItem('rebuild.backup.pre-v2', localStorage.getItem('rebuild.v1') ?? '{}')
  } catch {
    /* sin almacenamiento: se sigue sin respaldo local */
  }
  const writes: { kind: string; id: string; data: unknown }[] = []
  for (const m of migrateRows(allRows())) if (!has('event', m.id)) writes.push({ kind: 'event', id: m.id, data: m.data })
  for (const [id, def] of Object.entries(DEFAULT_HABITS)) if (!has('habit', id)) writes.push({ kind: 'habit', id, data: def })
  const ya = new Set(allRows().filter((r) => r.kind === 'schedule').map((r) => (r.data as Schedule).habit))
  for (const s of DEFAULT_SCHEDULES(today())) {
    const id = `${s.habit}@${s.from}`
    // Comer se cierra en la noche: a las 2 todavía no hay día que cerrar
    const viejo = s.habit === 'comer' && !allRows().some((r) => r.kind === 'schedule' && !r.deleted && (r.data as Schedule).habit === 'comer' && (r.data as Schedule).time !== '14:00')
    if (!ya.has(s.habit) || viejo) writes.push({ kind: 'schedule', id, data: s })
  }
  writes.push({ kind: 'meta', id: 'schema', data: { schema: SCHEMA, migratedAt: nowStamp() } })
  putMany(writes)
}

export type AppData = Data & { items: { id: string; data: Item }[]; eventRows: { id: string; data: Ev }[]; elecciones: Fila<Eleccion>[] }
export function useData(): AppData {
  const rows = useStore()
  return useMemo(() => {
    const habits: Record<string, HabitDef> = { ...DEFAULT_HABITS }
    const schedules: Schedule[] = []
    const eventRows: { id: string; data: Ev }[] = []
    const items: { id: string; data: Item }[] = []
    const elecciones: Fila<Eleccion>[] = []
    for (const r of Object.values(rows)) {
      if (r.deleted) continue
      if (r.kind === 'habit') habits[r.id] = { ...habits[r.id], ...(r.data as HabitDef), color: DEFAULT_HABITS[r.id]?.color ?? (r.data as HabitDef).color }
      else if (r.kind === 'schedule') schedules.push(r.data as Schedule)
      else if (r.kind === 'event') eventRows.push({ id: r.id, data: r.data as Ev })
      else if (r.kind === 'eleccion') elecciones.push({ id: r.id, data: r.data as Eleccion })
      else if (r.kind === 'item') items.push({ id: r.id, data: r.data as Item })
    }
    schedules.sort((a, b) => b.from.localeCompare(a.from)) // la más reciente primero
    return { habits, schedules, events: eventRows.map((e) => e.data), eventRows, items, elecciones }
  }, [rows])
}

// ---------- Acciones: cada una crea o corrige un solo registro ----------
/** Sí/no y opción: id fijo por día, así un doble toque o una sincronización repetida no duplican. */
export function setDay(habit: string, date: string, value: Ev['value'] | null, source: string, extra: Partial<Ev> = {}) {
  const id = boolId(habit, date)
  if (value === null) return remove('event', id)
  put('event', id, { habit, date, at: nowStamp(), value, source, ...extra } satisfies Ev)
}
export function addTake(mlAmount: number, date: string, source: string) {
  const id = `agua:${date}:${crypto.randomUUID()}`
  put('event', id, { habit: 'agua', date, at: nowStamp(), value: mlAmount, unit: 'ml', source } satisfies Ev)
  return id
}
export const removeEvent = (id: string) => remove('event', id)
export const updateHabit = (id: string, patch: Partial<HabitDef>) => put('habit', id, { ...(read<HabitDef>('habit', id) ?? DEFAULT_HABITS[id]), ...patch })
export const putItem = (id: string, item: Item) => put('item', id, item)
export const removeItem = (id: string) => remove('item', id)

/** Agrega detalle al registro del día (lo crea si no existe) sin perder lo que ya tenía. */
export function patchDay(habit: string, date: string, detail: Record<string, unknown>, value?: Ev['value']) {
  const was = read<Ev>('event', boolId(habit, date))
  setDay(habit, date, value ?? was?.value ?? 1, 'Hábitos', { ...(was?.note ? { note: was.note } : {}), detail: { ...was?.detail, ...detail } })
}

// ---------- Notas de cada hábito: frases, ideas, agradecimientos, páginas ----------
export type Note = { habit: string; tag: string; date: string; at: string; text: string; extra?: string; page?: number; done?: boolean; when?: string }
export function addNote(n: Omit<Note, 'at' | 'date'> & { date?: string }) {
  const id = `${n.habit}:${crypto.randomUUID()}`
  put('note', id, { date: today(), at: nowStamp(), ...n } satisfies Note)
  return id
}
export const editNote = (id: string, patch: Partial<Note>) => put('note', id, { ...read<Note>('note', id), ...patch })
export const dropNote = (id: string) => remove('note', id)

// ---------- Planes: cuándo, qué primero y qué cambiar ----------
export const usePlan = (id: string) => useDoc<Plan>('plan', id)
export const savePlan = (id: string, patch: Partial<Plan>) => put('plan', id, { ...read<Plan>('plan', id), ...patch })
/** Cambia hora o días desde hoy; lo anterior se queda en la historia. */
export function setMomento(d: AppData, habit: string, patch: { time?: string; days?: number[] }) {
  const was = scheduleOn(d.schedules, habit, today())
  const next: Schedule = { habit, days: patch.days ?? was?.days ?? [0, 1, 2, 3, 4, 5, 6], from: today() }
  const time = patch.time ?? was?.time
  if (time) next.time = time
  put('schedule', `${habit}@${today()}`, next)
}
/** Un cambio a prueba: guarda cómo iba para comparar en siete días. */
export const probar = (a: Ajuste, que: string, patch: Partial<Plan> = {}) => savePlan(a.habit, { ...patch, prueba: { desde: today(), que, antes: a.hechos, de: a.de } })

// ---------- Hoy: posponer, dejar pasar, día difícil ----------
export const setLuego = (habit: string, date: string, hasta: string) => put('luego', `${habit}:${date}`, { hasta })
export const setSalto = (habit: string, date: string, por: Motivo | null) => (por ? put('salto', `${habit}:${date}`, { habit, date, por } satisfies Salto) : has('salto', `${habit}:${date}`) && remove('salto', `${habit}:${date}`))
export const setDificil = (date: string, on: boolean) => put('modo', date, { dificil: on })
/** Lo marcas tú, o lo dice tu Diario cuando el día estuvo pesado. */
export const esDificil = (d: AppData, date: string) => read<{ dificil: boolean }>('modo', date)?.dificil ?? d.events.some((e) => e.habit === 'diario' && e.date === date && e.detail?.como === 'Pesado')
export const useSaltos = () => useRows<Salto>('salto').map((r) => r.data)
export function usePlanes() {
  const rows = useRows<Plan>('plan')
  return useMemo(() => Object.fromEntries(rows.map((r) => [r.id, r.data])) as Record<string, Plan>, [rows])
}

// ---------- Skincare: dos rutinas en un mismo registro ----------
export const SKIN = { am: ['Limpiador', 'Hidratante', 'Protector solar'], pm: ['Limpiador', 'Hidratante'] }
export type Half = 'am' | 'pm'
/** Pasos hechos de una rutina. Un registro anterior sin detalle cuenta como las dos. */
export const skinDone = (ev: Ev | undefined, k: Half, steps: string[]) => (!ev ? [] : ev.detail ? ((ev.detail[k] as string[]) ?? []) : steps)
export function setSkin(date: string, k: Half, list: string[]) {
  const c = { ...SKIN, ...read<typeof SKIN>('card', 'skincare') }
  const ev = read<Ev>('event', boolId('skincare', date))
  const next = { am: skinDone(ev, 'am', c.am), pm: skinDone(ev, 'pm', c.pm), [k]: list }
  if (!next.am.length && !next.pm.length) return setDay('skincare', date, null, 'Hábitos')
  const full = (h: Half) => c[h].every((x) => next[h].includes(x))
  patchDay('skincare', date, next, full('am') && full('pm') ? 1 : 'parcial')
}

// ---------- Deshacer: guarda cómo estaban los registros y los devuelve igual ----------
export function conDeshacer(rows: [kind: string, id: string][], fn: () => void) {
  const was = rows.map(([k, id]) => [k, id, read<object>(k, id)] as const)
  fn()
  return () => was.forEach(([k, id, v]) => (v ? put(k, id, v) : remove(k, id)))
}

// ---------- Libro actual ----------
export const LIBRO = { title: 'Kitchen Confidential', author: 'Anthony Bourdain', page: 200, total: 312 }
export const libro = () => ({ ...LIBRO, ...read<Partial<typeof LIBRO>>('card', 'libros') })
/** Avanza a una página y suma lo leído al día. `desde` corrige dónde ibas de verdad. Devuelve cómo deshacerlo y si se terminó el libro. */
export function avanzaLibro(date: string, to: number, desde?: number) {
  const c = libro()
  const de = desde ?? c.page
  const page = Math.min(c.total, Math.max(0, to))
  const fin = page >= c.total && c.page < c.total
  const nota = `libros:fin:${c.title}`
  const undo = conDeshacer([['card', 'libros'], ['habit', 'libros'], ['event', boolId('libros', date)], ['note', nota]], () => {
    const ev = read<Ev>('event', boolId('libros', date))
    patchDay('libros', date, { paginas: Math.max(0, page - de) + Number(ev?.detail?.paginas ?? 0), hasta: page })
    put('card', 'libros', { ...c, page })
    updateHabit('libros', { measure: `${c.title}, p. ${page} de ${c.total}` })
    if (fin) put('note', nota, { habit: 'libros', tag: 'terminado', date, at: nowStamp(), text: c.title, extra: c.author, page: c.total } satisfies Note)
  })
  return { undo, page, fin, title: c.title }
}

// ---------- Ejercicio: toca el músculo que lleva más tiempo sin salir ----------
export const FOCO = ['Pecho', 'Espalda', 'Pierna', 'Hombro', 'Brazo', 'Cardio']
export const turnos = (events: Ev[], date: string) =>
  FOCO.slice(0, 5)
    .map((f) => [f, events.reduce((a, e) => (e.habit === 'ejercicio' && e.date < date && e.date > a && (e.detail?.foco as string[] | undefined)?.includes(f) ? e.date : a), '')] as const)
    .sort((a, b) => a[1].localeCompare(b[1]))

// ---------- Sueño: horas de anoche ----------
export type Sueno = { h: number }
export const setSueno = (date: string, h: number) => put('sueno', date, { h } satisfies Sueno)
