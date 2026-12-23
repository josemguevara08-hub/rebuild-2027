// Datos ficticios. Cada caso dice qué entra y qué debe salir.
import { describe, expect, it } from 'vitest'
import { casilla, dias, enCasilla, fechaDe, gracia, indice, nivel, region } from './aventura'
import { DEFAULT_HABITS, DEFAULT_SCHEDULES, addDays, type Ev } from './domain'
import { status, type Data } from './metrics'
import { interpreta } from './vaciar'

const HOY = '2026-12-22' // martes
const base = (events: Ev[]): Data => ({ habits: DEFAULT_HABITS, schedules: DEFAULT_SCHEDULES('2026-12-01'), events })
const ev = (habit: string, date: string, value: Ev['value'] = 1, detail?: Ev['detail']): Ev => ({ habit, date, at: `${date}T10:00:00`, value, source: 'prueba', detail })

describe('vaciar la cabeza', () => {
  const c = (s: string) => interpreta(s, HOY)[0]
  it.each([
    ['dentista el martes a las 4', { title: 'Dentista', date: '2026-12-29', time: '16:00' }],
    ['llamar a Ana mañana 10am', { title: 'Llamar a Ana', date: '2026-12-23', time: '10:00' }],
    ['junta 16:30', { title: 'Junta', date: HOY, time: '16:30' }],
    ['café 9:15', { title: 'Café', date: HOY, time: '09:15' }],
    ['regar plantas en la mañana', { title: 'Regar plantas', date: HOY, time: '09:00' }],
    ['cena a las 8 de la noche el viernes', { title: 'Cena', date: '2026-12-25', time: '20:00' }],
    ['pagar luz 5 de enero', { title: 'Pagar luz', date: '2027-01-05', time: undefined }],
    ['pasado mañana comprar 3 regalos', { title: 'Comprar 3 regalos', date: '2026-12-24', time: undefined }],
    ['comprar pan', { title: 'Comprar pan', date: HOY, time: undefined }],
    ['mañana', { title: 'mañana', date: '2026-12-23', time: undefined }],
  ])('%s', (t, r) => expect(c(t)).toEqual(r))
  it.each([
    ['leí 12 páginas', 'libros', { n: 12, u: 'pag' }],
    ['leí hasta la 215', 'libros', { n: 215, u: 'hasta' }],
    ['me acabé una botella', 'agua', { n: 1, u: 'botella' }],
    ['tomé dos vasos de agua', 'agua', { n: 2, u: 'vaso' }],
    ['tomé 1.5 litros de agua', 'agua', { n: 1500, u: 'ml' }],
    ['medité 5 min', 'meditar', { n: 5, u: 'min' }],
    ['entrené pecho y brazo', 'ejercicio', { foco: ['Pecho', 'Brazo'] }],
    ['caminé 20 minutos', 'ejercicio', { n: 20, u: 'min' }],
    ['dormí siete horas', 'sueno', { n: 7 }],
    ['dormí 7 horas y media', 'sueno', { n: 7.5 }],
    ['hice mi lección de francés', 'frances', {}],
    ['hice skincare en la noche', 'skincare', { half: 'pm' }],
    ['gracias por el café de la mañana', 'gracias', { texto: 'El café de la mañana' }],
  ])('ya hecho: %s', (t, habit, r) => expect(c(t).log).toEqual({ habit, ...r }))
  it('lo que está por hacerse no se registra, y ayer es ayer', () => {
    expect(c('leer 10 páginas mañana')).toMatchObject({ title: 'Leer 10 páginas', date: '2026-12-23' })
    expect(c('leer 10 páginas mañana').log).toBeUndefined()
    expect(c('ayer leí 5 páginas').date).toBe('2026-12-21')
    expect(interpreta('leí 5 páginas', '2026-12-30', HOY)[0].date).toBe(HOY)
  })
  it('separa por renglón y por coma', () => expect(interpreta('pan, leche\nllamar al doctor', HOY).map((x) => x.title)).toEqual(['Pan', 'Leche', 'Llamar al doctor']))
})

describe('aventura', () => {
  it('niveles a los 1, 7, 30 y 100 días', () => expect([0, 1, 6, 7, 30, 100].map(nivel)).toEqual([0, 1, 1, 2, 3, 4]))
  it('siete cumplidos dan un día libre y una falta lo gasta, sin bajar de cero', () => {
    const siete = Array.from({ length: 7 }, (_, i) => ev('meditar', addDays(HOY, -7 + i)))
    expect(gracia(base(siete), 'meditar', HOY)).toBe(1)
    expect(gracia(base([...siete, ev('agua', '2026-12-14', 700)]), 'meditar', HOY)).toBe(0)
    expect(gracia(base([ev('agua', '2026-12-14', 700)]), 'meditar', HOY)).toBe(0)
  })
  it('Mi decisión cuenta el cierre aunque haya episodio, y Comer cuenta solo con honestidad', () => {
    const d = base([ev('decision', '2026-12-10', 'episodio'), ev('comer', '2026-12-10', 'fuera', { honestidad: 'total' }), ev('comer', '2026-12-11', 'en_rango')])
    expect([dias(d, 'decision', HOY), dias(d, 'comer', HOY)]).toEqual([1, 1])
  })
  it('el mapa cubre hasta el 31 de diciembre de 2027 y cada casilla regresa a su día', () => {
    expect(fechaDe(395)).toBe('2027-12-31')
    expect([region('2026-12-31'), region('2027-01-01'), region('2027-12-31')]).toEqual([0, 1, 12])
    for (let i = 0; i < 396; i++) {
      const { x, y } = casilla(i)
      expect(enCasilla(x, y)).toBe(i)
      expect(indice(fechaDe(i))).toBe(i)
    }
  })
  it('una sola rutina de skincare es parcial', () => expect(status(base([ev('skincare', HOY, 'parcial')]), 'skincare', HOY, HOY)).toBe('parcial'))
})
