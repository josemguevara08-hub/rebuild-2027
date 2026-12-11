// Puente entre el almacén y el modelo v2: lee definiciones, programación y eventos, y ofrece las acciones.
import { useMemo } from 'react'
import { DEFAULT_HABITS, DEFAULT_SCHEDULES, boolId, iso, type Ev, type HabitDef, type Item, type Schedule } from './domain'
import { migrateRows, SCHEMA } from './migrate'
import type { Data } from './metrics'
import { allRows, has, put, putMany, read, remove, useStore } from './store'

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
  for (const s of DEFAULT_SCHEDULES(today())) {
    const id = `${s.habit}@${s.from}`
    if (!has('schedule', id)) writes.push({ kind: 'schedule', id, data: s })
  }
  writes.push({ kind: 'meta', id: 'schema', data: { schema: SCHEMA, migratedAt: nowStamp() } })
  putMany(writes)
}

export type AppData = Data & { items: { id: string; data: Item }[]; eventRows: { id: string; data: Ev }[] }
export function useData(): AppData {
  const rows = useStore()
  return useMemo(() => {
    const habits: Record<string, HabitDef> = { ...DEFAULT_HABITS }
    const schedules: Schedule[] = []
    const eventRows: { id: string; data: Ev }[] = []
    const items: { id: string; data: Item }[] = []
    for (const r of Object.values(rows)) {
      if (r.deleted) continue
      if (r.kind === 'habit') habits[r.id] = { ...habits[r.id], ...(r.data as HabitDef) }
      else if (r.kind === 'schedule') schedules.push(r.data as Schedule)
      else if (r.kind === 'event') eventRows.push({ id: r.id, data: r.data as Ev })
      else if (r.kind === 'item') items.push({ id: r.id, data: r.data as Item })
    }
    schedules.sort((a, b) => b.from.localeCompare(a.from)) // la más reciente primero
    return { habits, schedules, events: eventRows.map((e) => e.data), eventRows, items }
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
