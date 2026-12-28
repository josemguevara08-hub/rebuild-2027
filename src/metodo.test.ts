import { describe, expect, it } from 'vitest'
import { DEFAULT_HABITS, DEFAULT_SCHEDULES, addDays, range, type Ev } from './domain'
import type { Data } from './metrics'
import { METODO, ajuste, arraigo, faltas, fila, mazo, prueba, recordatorio, regresos, type Salto } from './metodo'

const T = '2026-12-28' // lunes
const ev = (habit: string, date: string, h = '12:30', value: Ev['value'] = 1): Ev => ({ habit, date, at: `${date}T${h}:00`, value, source: 't' })
const base = (events: Ev[]): Data => ({ habits: DEFAULT_HABITS, schedules: DEFAULT_SCHEDULES('2026-12-01'), events })
const P = (habit: string, time: string, hecho = false) => ({ habit, time, hecho })

describe('método', () => {
  it('cada hábito tiene el suyo', () => expect(Object.keys(METODO).sort()).toEqual(Object.keys(DEFAULT_HABITS).sort()))
  it('volver después de faltar cuenta; faltar sin haber empezado, no', () => {
    const d = base([ev('meditar', '2026-12-20'), ev('meditar', '2026-12-23')])
    expect(faltas(d, 'meditar', '2026-12-23', T)).toBe(2)
    expect(regresos(d, 'meditar', T)).toBe(1)
    expect(faltas(d, 'frances', T, T)).toBe(0)
  })
  it('el descanso no es falta: ejercicio de viernes a lunes', () => expect(faltas(base([ev('ejercicio', '2026-12-25')]), 'ejercicio', T, T)).toBe(0))
  it('no premia volver en lo que no lleva presión', () => expect(regresos(base([ev('decision', '2026-12-20', '23:00', 'episodio'), ev('decision', '2026-12-25', '23:00', 'mantuve')]), 'decision', T)).toBe(0))
  it('arraigo: 66 repeticiones llegan al 95 % y faltar un día casi no resta', () => {
    const f = range('2026-10-24', T)
    expect(f.length).toBe(66)
    const a = arraigo(base(f.map((x) => ev('meditar', x))), 'meditar', T).v
    expect(a).toBeGreaterThan(0.95)
    const b = arraigo(base([...f.filter((x) => x !== '2026-12-10').map((x) => ev('meditar', x)), ev('agua', '2026-12-10')]), 'meditar', T).v
    expect(a - b).toBeLessThan(0.02)
  })
})
describe('fila', () => {
  const d = base([])
  const pide = [P('skincare', '07:30'), P('frances', '11:00'), P('meditar', '12:30'), P('ejercicio', '18:30'), P('gracias', '22:45')]
  it('primero lo de esta hora', () => expect(fila(d, T, T, '12:40', pide).turnos[0].habit).toBe('meditar'))
  it('el agua entra segunda si vas atrás', () => expect(fila(d, T, T, '12:40', pide).turnos[1].habit).toBe('agua'))
  it('lo que viene va al final y no se marca como ya', () => {
    const t = fila(d, T, T, '12:40', pide).turnos
    expect(t.filter((x) => !x.ya).map((x) => x.habit)).toEqual(['ejercicio', 'gracias'])
  })
  it('de noche no persigue lo del día', () => expect(fila(d, T, T, '22:00', pide).turnos.map((x) => x.habit)).toEqual(['gracias']))
  it('respeta luego y hoy no', () => {
    expect(fila(d, T, T, '12:40', pide, { luego: { meditar: '18:00' }, saltos: ['frances'] }).turnos.map((x) => x.habit)).not.toContain('meditar')
    expect(fila(d, T, T, '18:05', pide, { luego: { meditar: '18:00' } }).turnos[0].habit).toBe('meditar')
  })
  it('lo hecho sale de la fila y suma', () => expect(fila(d, T, T, '12:40', [P('meditar', '12:30', true), P('frances', '11:00')])).toMatchObject({ hechos: 1, total: 2 }))
})
describe('ajuste', () => {
  const dias = range(addDays(T, -14), addDays(T, -1))
  const vivos = dias.map((x) => ev('agua', x)) // hubo registro de algo cada día
  const salto = (por: Salto['por']): Salto[] => dias.slice(0, 5).map((date) => ({ habit: 'meditar', date, por }))
  it('sin datos suficientes no opina', () => expect(ajuste(base([]), 'meditar', [], T)).toBeNull())
  it('cambia según el motivo', () => {
    const d = base(vivos)
    expect(ajuste(d, 'meditar', salto('tiempo'), T)?.accion).toBe('chica')
    expect(ajuste(d, 'meditar', salto('ganas'), T)?.accion).toBe('antojo')
    expect(ajuste(d, 'meditar', salto('olvido'), T)?.accion).toBe('ancla')
  })
  it('propone la hora en que de verdad sale', () => {
    const a = ajuste(base([...vivos, ...dias.slice(0, 10).map((x) => ev('meditar', x, '20:10'))]), 'meditar', [], T)
    expect(a).toMatchObject({ accion: 'hora', time: '20:15' })
  })
  it('no opina en lo que no lleva presión ni durante una prueba', () => {
    expect(ajuste(base(vivos), 'comer', [], T)).toBeNull()
    expect(ajuste(base(vivos), 'meditar', [], T, { prueba: { desde: addDays(T, -3), que: 'x', antes: 1, de: 7 } })).toBeNull()
  })
  it('a los siete días dice si sirvió', () => {
    const d = base([...vivos, ...dias.slice(7).map((x) => ev('meditar', x))])
    expect(prueba(d, 'meditar', { prueba: { desde: dias[7], que: 'x', antes: 2, de: 7 } }, T)).toMatchObject({ hechos: 7, de: 7, mejor: true })
  })
})
describe('francés y calendario', () => {
  const F: [string, string][] = [['a', '1'], ['b', '2'], ['c', '3']]
  it('la que ya toca va primero y la recién dicha al final', () => {
    const m = mazo(F, [{ text: 'c', date: '2026-12-26' }, { text: 'a', date: T }], T)
    expect(m.map((x) => x.f[0])).toEqual(['c', 'b', 'a'])
  })
  it('casi la regresa mañana', () => expect(mazo(F, [{ text: 'a', date: '2026-12-20' }, { text: 'a', date: '2026-12-27', casi: true }], T)[0].f[0]).toBe('a'))
  it('el recordatorio no dice de qué hábito es', () => {
    const r = recordatorio([0, 2], '18:30', '2026-12-29')
    expect(r.ics).toContain('DTSTART:20261230T183000')
    expect(r.ics).toContain('BYDAY=MO,WE')
    expect(r.ics).not.toMatch(/meditar|camila|decisi/i)
  })
})
