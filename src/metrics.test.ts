// Pruebas con datos ficticios. Cada caso dice qué entra y qué debe salir.
import { describe, expect, it } from 'vitest'
import { DEFAULT_HABITS, DEFAULT_SCHEDULES, boolId, type Ev } from './domain'
import { coverage, metOn, ml, planProgress, status, windowOf, type Data } from './metrics'
import { migrateRows } from './migrate'

const FROM = '2026-12-01'
const TODAY = '2026-12-15' // martes
const base = (events: Ev[]): Data => ({ habits: DEFAULT_HABITS, schedules: DEFAULT_SCHEDULES(FROM), events })
const ev = (habit: string, date: string, value: Ev['value'], unit?: Ev['unit']): Ev => ({ habit, date, at: `${date}T10:00:00`, value, unit, source: 'prueba' })

describe('agua', () => {
  it('700 ml desde Mi día y 250 ml desde Agua suman 950 ml en ambas vistas', () => {
    const d = base([ev('agua', TODAY, 700, 'ml'), ev('agua', TODAY, 250, 'ml')])
    expect(ml(d.events, TODAY)).toBe(950)
    expect(status(d, 'agua', TODAY, TODAY)).toBe('parcial')
  })
  it('al llegar a 3,500 ml se cumple y aparece en el calendario; al deshacer una toma vuelve a parcial', () => {
    const tomas = [700, 700, 700, 700, 700].map((v) => ev('agua', TODAY, v, 'ml'))
    expect(status(base(tomas), 'agua', TODAY, TODAY)).toBe('cumplido')
    expect(metOn(base(tomas), TODAY, TODAY)).toContain('agua')
    const sinUna = base(tomas.slice(0, 4))
    expect(status(sinUna, 'agua', TODAY, TODAY)).toBe('parcial')
    expect(metOn(sinUna, TODAY, TODAY)).not.toContain('agua')
  })
  it('los vasos antiguos no cuentan para la meta en ml', () => {
    expect(ml([ev('agua', TODAY, 8, 'vaso')], TODAY)).toBe(0)
  })
})

describe('Mi decisión y estados del día', () => {
  it('mantuve cumple, episodio es parcial, y un día vacío es «sin registro», no fallado', () => {
    const d = base([ev('decision', '2026-12-10', 'mantuve'), ev('decision', '2026-12-11', 'episodio'), ev('agua', '2026-12-12', 700, 'ml')])
    expect(status(d, 'decision', '2026-12-10', TODAY)).toBe('cumplido')
    expect(status(d, 'decision', '2026-12-11', TODAY)).toBe('parcial')
    expect(status(d, 'decision', '2026-12-12', TODAY)).toBe('omitido') // hubo capturas ese día, pero no esta
    expect(status(d, 'decision', '2026-12-13', TODAY)).toBe('sin_registro')
  })
  it('un día de descanso programado se distingue de un día sin capturas', () => {
    const d = base([])
    expect(status(d, 'ejercicio', '2026-12-13', TODAY)).toBe('descanso') // domingo
    expect(status(d, 'ejercicio', '2026-12-14', TODAY)).toBe('sin_registro') // lunes
  })
  it('hoy todavía no es omitido: está pendiente', () => {
    expect(status(base([]), 'meditar', TODAY, TODAY)).toBe('pendiente')
  })
})

describe('ventanas, cobertura y plan', () => {
  it('cuenta programadas, cumplidas, parciales y sin registro por separado', () => {
    const dates = ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14']
    const d = base([ev('ejercicio', '2026-12-08', 1), ev('ejercicio', '2026-12-09', 'minima'), ev('agua', '2026-12-10', 700, 'ml')])
    const w = windowOf(d, 'ejercicio', dates, TODAY)
    expect(w).toEqual({ programadas: 5, cumplidas: 2, parciales: 0, omitidas: 1, sin_registro: 2, pendientes: 0 })
    expect(coverage(d.events, dates)).toBe(3)
  })
  it('el avance del plan de hoy cuenta los cuatro hábitos del plan programados', () => {
    const d = base([ev('meditar', TODAY, 1), ev('decision', TODAY, 'mantuve')])
    expect(planProgress(d, TODAY)).toEqual({ done: 2, total: 4 })
  })
  it('un mismo hábito marcado dos veces con el mismo id deja un solo registro', () => {
    const store = new Map<string, Ev>()
    store.set(boolId('meditar', TODAY), ev('meditar', TODAY, 1))
    store.set(boolId('meditar', TODAY), ev('meditar', TODAY, 1))
    expect([...store.values()].filter((e) => e.habit === 'meditar').length).toBe(1)
  })
})

describe('migración v1 → v2', () => {
  const rows = [
    { kind: 'day', id: '2026-12-09', data: { nofap: 'limpio', mfp: true, honesty: 'masomenos', water: 4, exType: 'Pesas', exMin: 50, extras: ['meditar', 'leer', 'buddy'] } },
    { kind: 'day', id: '2026-12-10', data: { nofap: 'cai', nofapWhen: 'noche', nofapTriggers: ['cel en la cama'] } },
    { kind: 'night', id: '2026-12-09', data: { rating: 'bien' } },
  ]
  it('convierte cada dato a su tarjeta sin inventar información', () => {
    const out = migrateRows(rows).map((x) => x.data)
    const get = (h: string, date = '2026-12-09') => out.find((e) => e.habit === h && e.date === date)
    expect(get('decision')?.value).toBe('mantuve')
    expect(get('decision', '2026-12-10')).toMatchObject({ value: 'episodio', note: 'noche, cel en la cama' })
    expect(get('comer')).toMatchObject({ value: 'mfp', detail: { honestidad: 'masomenos' } }) // registrado, no «comí bien»
    expect(get('agua')).toMatchObject({ value: 4, unit: 'vaso' })
    expect(get('ejercicio')).toMatchObject({ value: 1, detail: { modalidad: 'Pesas', minutos: 50 } })
    expect(get('libros')?.note).toBe('Actividad sin título conocido')
    expect(get('gastos')?.value).toBe('revise')
  })
  it('es repetible: correrla dos veces produce los mismos ids', () => {
    expect(migrateRows(rows).map((x) => x.id)).toEqual(migrateRows(rows).map((x) => x.id))
  })
  it('los datos migrados de comida quedan como parciales, no como comer bien', () => {
    const evs = migrateRows(rows).map((x) => x.data)
    expect(status(base(evs), 'comer', '2026-12-09', TODAY)).toBe('parcial')
  })
})
