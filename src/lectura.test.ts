import { describe, expect, it } from 'vitest'
import { cambio, consejo, mmss, recuerdo, ritmo, tocan, type Repaso, type Sesion } from './lectura'

const s = (n: number, paginas: number, min: number, claro?: 0 | 1 | 2, libro = 'A'): Sesion => ({ libro, date: `2027-01-${String(n).padStart(2, '0')}`, at: `2027-01-${String(n).padStart(2, '0')}T12:00:00Z`, seg: min * 60, desde: 0, paginas, claro })
const r = (n: number, text: string, extra: string): Repaso => ({ text, extra, date: `2027-01-${String(n).padStart(2, '0')}`, at: `2027-01-${String(n).padStart(2, '0')}T12:00:00Z` })

describe('ritmo', () => {
  it('junta páginas y tiempo, y no mezcla libros', () => {
    expect(ritmo([s(1, 10, 20), s(2, 1, 5), s(3, 50, 10, 2, 'B')], 'A')).toBeCloseTo((25 * 60) / 11)
    expect(ritmo([], 'A')).toBe(0)
  })
  it('una sesión sin páginas no cuenta para el ritmo', () => expect(ritmo([s(1, 10, 20), s(2, 0, 30)], 'A')).toBe(120))
  it('compara el inicio con lo último solo desde seis sesiones', () => {
    const x = [1, 2, 3, 4, 5].map((n) => s(n, 10, 20))
    expect(cambio(x, 'A')).toBeNull()
    expect(cambio([...x.slice(0, 3), s(4, 10, 15), s(5, 10, 15), s(6, 10, 15)], 'A')).toEqual({ antes: 120, ahora: 90 })
  })
  it('se lee en minutos y segundos', () => expect([mmss(45), mmss(60), mmss(92.4)]).toEqual(['45 s', '1 min', '1 min 32 s']))
})
describe('consejo: la velocidad espera a la comprensión', () => {
  it('primero conoce tu ritmo', () => expect(consejo([s(1, 10, 20, 2)], [], 'A')).toMatchObject({ modo: 'base', titulo: 'Faltan 2 sesiones para conocer tu ritmo' }))
  it('tres claras: propone subir', () => {
    const c = consejo([s(1, 10, 20, 2), s(2, 10, 20, 2), s(3, 10, 20, 2)], [], 'A')
    expect(c.modo).toBe('sube')
    expect(c.detalle).toContain('19 min, en lugar de 20 min')
  })
  it('si te perdiste en la última, baja', () => expect(consejo([s(1, 10, 20, 2), s(2, 10, 20, 2), s(3, 10, 20, 0)], [], 'A').modo).toBe('baja'))
  it('claro pero se olvida: no sube', () => expect(consejo([s(1, 10, 20, 2), s(2, 10, 20, 2), s(3, 10, 20, 2)], [r(2, 'x', 'no'), r(3, 'y', 'no'), r(4, 'x', 'medias'), r(5, 'y', 'no')], 'A').modo).toBe('quieto'))
})
describe('recordar', () => {
  it('a medias vale medio', () => expect(recuerdo([r(1, 'x', 'si'), r(2, 'x', 'medias')])).toEqual({ de: 2, v: 0.75 }))
  it('vuelve al día siguiente, luego a los tres, y si se fue, otra vez mañana', () => {
    const n = [{ id: 'x', date: '2027-01-01' }]
    expect(tocan(n, [], '2027-01-01')).toEqual([])
    expect(tocan(n, [], '2027-01-02')).toEqual(['x'])
    expect(tocan(n, [r(2, 'x', 'si')], '2027-01-04')).toEqual([])
    expect(tocan(n, [r(2, 'x', 'si')], '2027-01-05')).toEqual(['x'])
    expect(tocan(n, [r(2, 'x', 'no')], '2027-01-03')).toEqual(['x'])
  })
})
