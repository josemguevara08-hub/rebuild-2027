import { describe, expect, it } from 'vitest'
import { abierta, avisoFechas, cambia, leer, muda, paraElegir, periodo, porCerrar, revisada, siguiente, sirvieron, toca, type Eleccion } from './eleccion'

const e = (x: Partial<Eleccion> = {}): Eleccion => ({ tipo: 'semana', desde: '2027-01-04', hasta: '2027-01-10', modo: 'cambiar', texto: 'Texto de prueba', dias: ['2027-01-08'], hora: '18:30', at: '2027-01-03T18:00:00Z', ...x })
const fila = (x: Partial<Eleccion> = {}, id = 'a') => ({ id, data: e(x) })

describe('periodos', () => {
  it('semana, quincena y mes', () => {
    expect(periodo('semana', '2027-01-06')).toMatchObject({ desde: '2027-01-04', hasta: '2027-01-10' })
    expect(periodo('quincena', '2027-02-20')).toMatchObject({ desde: '2027-02-16', hasta: '2027-02-28' })
    expect(periodo('mes', '2027-01-31')).toMatchObject({ desde: '2027-01-01', hasta: '2027-01-31' })
  })
  it('el siguiente empieza al otro día; uno propio dura lo mismo', () => {
    expect(siguiente(periodo('quincena', '2027-01-10'))).toMatchObject({ desde: '2027-01-16', hasta: '2027-01-31' })
    expect(siguiente(periodo('mes', '2027-01-10'))).toMatchObject({ desde: '2027-02-01', hasta: '2027-02-28' })
    expect(siguiente({ tipo: 'propio', desde: '2027-01-05', hasta: '2027-01-14' })).toMatchObject({ desde: '2027-01-15', hasta: '2027-01-24' })
  })
  it('el domingo se elige para la semana que viene', () => {
    expect(paraElegir('semana', '2027-01-03').desde).toBe('2027-01-04')
    expect(paraElegir('semana', '2027-01-06').desde).toBe('2027-01-04')
  })
  it('repetir conserva el día de la semana', () => {
    expect(muda(['2027-01-08'], periodo('semana', '2027-01-08'), periodo('semana', '2027-01-11'))).toEqual(['2027-01-15'])
    expect(muda(['2027-01-08', '2027-01-15'], periodo('quincena', '2027-01-01'), periodo('quincena', '2027-01-16'))).toEqual(['2027-01-29'])
  })
})
describe('recordar en su momento', () => {
  it('sale desde su hora y calla a las 8 p. m.', () => {
    const x = [fila()]
    expect(toca(x, '2027-01-08', '18:29')).toBeUndefined()
    expect(toca(x, '2027-01-08', '18:30')?.id).toBe('a')
    expect(toca(x, '2027-01-08', '20:00')).toBeUndefined()
    expect(toca(x, '2027-01-07', '18:30')).toBeUndefined()
  })
  it('luego lo mueve; contestar o cerrar lo quita', () => {
    expect(toca([fila()], '2027-01-08', '18:40', { a: '19:00' })).toBeUndefined()
    expect(toca([fila({ respuestas: { '2027-01-08': 'si' } })], '2027-01-08', '19:00')).toBeUndefined()
    expect(toca([fila({ cierre: { date: '2027-01-07', sirvio: 'si', sigue: 'dejo' } })], '2027-01-08', '19:00')).toBeUndefined()
  })
  it('muestra tu pregunta, o tus palabras tal cual', () => expect([leer(e({ pregunta: '¿Y?' })), leer(e({ pregunta: ' ' }))]).toEqual(['¿Y?', 'Texto de prueba']))
})
describe('cambiar y cerrar', () => {
  it('guarda cómo decía y conserva lo contestado en días pasados', () => {
    const x = e({ dias: ['2027-01-05', '2027-01-08'], respuestas: { '2027-01-05': 'si', '2027-01-08': 'si' } })
    const y = cambia(x, { ...x, texto: 'Otra cosa' }, '2027-01-08', 'ya')
    expect(y.antes).toEqual([{ at: 'ya', texto: 'Texto de prueba' }])
    expect(y.respuestas).toEqual({ '2027-01-05': 'si' })
    expect(cambia(x, { ...x }, '2027-01-08', 'ya')).toMatchObject({ respuestas: x.respuestas })
  })
  it('se puede cerrar desde el último día, y solo hay una abierta', () => {
    expect([porCerrar(e(), '2027-01-09'), porCerrar(e(), '2027-01-10')]).toEqual([false, true])
    expect(abierta([fila({ cierre: { date: 'x', sirvio: 'si', sigue: 'repito' } }), fila({}, 'b')])?.id).toBe('b')
  })
  it('una revisión por semana, y lo que sirvió no se repite en la lista', () => {
    const ev = [{ habit: 'gastos', date: '2027-01-06' }]
    expect(revisada(ev, '2027-01-10')).toBe(ev[0])
    expect(revisada(ev, '2027-01-11')).toBeUndefined()
    const c = { date: 'x', sirvio: 'si', sigue: 'dejo' } as const
    expect(sirvieron([fila({ cierre: c }), fila({ cierre: c }, 'b'), fila({ texto: 'No', cierre: { ...c, sirvio: 'no' } }, 'c')])).toHaveLength(1)
  })
  it('el aviso de calendario no dice de qué es', () => {
    const { ics } = avisoFechas(['2027-01-08', '2027-01-15'], '18:30')
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2)
    expect(ics).toContain('DTSTART:20270108T183000')
    expect(ics).not.toMatch(/gasto|buddy|prueba/i)
  })
})
