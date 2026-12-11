// Migración versionada de la v1 (Hoy con 3 fundamentales) al esquema v2 (eventos por hábito).
// Es repetible: los ids son deterministas, así que correrla dos veces da el mismo resultado.
// No borra nada: los registros viejos se quedan como historial.
import { boolId, type Ev } from './domain'

type OldDay = {
  nofap?: 'limpio' | 'cai'
  nofapWhen?: string
  nofapTriggers?: string[]
  mfp?: boolean
  honesty?: string
  water?: number
  exType?: string
  exMin?: number
  extras?: string[]
}
type Row = { kind: string; id: string; data: unknown; deleted?: boolean }

export const SCHEMA = 2
const EXTRA_TO: Record<string, string> = { meditar: 'meditar', leer: 'libros', journaling: 'diario', skincare: 'skincare', buddy: 'gastos' }

export function migrateRows(rows: Row[]): { id: string; data: Ev }[] {
  const out: { id: string; data: Ev }[] = []
  const at = (date: string) => `${date}T12:00:00`
  for (const r of rows) {
    if (r.kind !== 'day' || r.deleted) continue
    const date = r.id
    const d = (r.data ?? {}) as OldDay
    const ev = (habit: string, value: Ev['value'], extra: Partial<Ev> = {}) =>
      out.push({ id: boolId(habit, date), data: { habit, date, at: at(date), value, source: 'migracion v1', ...extra } })
    if (d.nofap === 'limpio') ev('decision', 'mantuve')
    if (d.nofap === 'cai') ev('decision', 'episodio', { note: [d.nofapWhen, ...(d.nofapTriggers ?? [])].filter(Boolean).join(', ') || undefined })
    // Registrar en MyFitnessPal no demuestra calidad nutricional: queda como registrado, sin criterio de rango.
    if (d.mfp === true) ev('comer', 'mfp', { detail: { honestidad: d.honesty ?? null } })
    // El agua antigua está en vasos y no consta su tamaño: se conserva en vasos, sin convertir a ml.
    if (d.water && d.water > 0)
      out.push({ id: `agua:${date}:v1`, data: { habit: 'agua', date, at: at(date), value: d.water, unit: 'vaso', source: 'migracion v1' } })
    if (d.exType) ev('ejercicio', 1, { detail: { modalidad: d.exType, minutos: d.exMin ?? null } })
    for (const x of d.extras ?? []) {
      const h = EXTRA_TO[x]
      if (!h) continue
      ev(h, x === 'buddy' ? 'revise' : 1, x === 'leer' ? { note: 'Actividad sin título conocido' } : {})
    }
  }
  return out
}
