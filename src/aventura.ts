// La aventura: un objeto por hábito y un mapa que se destapa un día a la vez. Funciones puras; nada se pierde nunca.
import { addDays, parse } from './domain'
import { regresos } from './metodo'
import { captured, status, windowOf, type Data } from './metrics'

export const NIVELES = [1, 7, 30, 100]
export const NOMBRE_NIVEL = ['Por hallar', 'Hallado', 'Templado', 'Afinado', 'Maestro']
export const OBJETOS: Record<string, { name: string; perk: string }> = {
  ejercicio: { name: 'Guantes de piedra', perk: 'Para mover lo que ayer no se movía' },
  meditar: { name: 'Campana quieta', perk: 'Suena antes de que contestes' },
  camila: { name: 'Farol de dos luces', perk: 'Alumbra mejor cuando escuchas' },
  decision: { name: 'Escudo de medianoche', perk: 'Crece cada noche que cierras el día, como haya ido' },
  agua: { name: 'Cantimplora honda', perk: 'Siempre alcanza para el siguiente tramo' },
  comer: { name: 'Olla de barro', perk: 'Crece cuando cierras el día con honestidad' },
  skincare: { name: 'Espejo de río', perk: 'Dos minutos para ti, al salir y al volver' },
  frances: { name: 'Caracola de voces', perk: 'Guarda lo que ya dices en voz alta' },
  libros: { name: 'Brújula de papel', perk: 'Apunta a la página donde te quedaste' },
  diario: { name: 'Pluma de garza', perk: 'Escribe aunque sea un toque' },
  gracias: { name: 'Frasco de luciérnagas', perk: 'Alumbra en las noches flojas' },
  terapia: { name: 'Catalejo', perk: 'Deja ver lejos lo que de cerca abruma' },
  gastos: { name: 'Morral de monedas', perk: 'Pesa menos cuando lo revisas' },
  ukelele: { name: 'Ukelele del camino', perk: 'Abre puertas en los pueblos' },
}
/** Días que cuentan para un objeto. En Mi decisión y Comer cuenta cerrar el día, no el resultado. */
export function dias(d: Data, id: string, today: string) {
  const set = new Set(d.events.filter((e) => e.habit === id && (id !== 'comer' || e.detail?.honestidad)).map((e) => e.date))
  if (id === 'agua' || id === 'skincare') for (const x of set) if (status(d, id, x, today) !== 'cumplido') set.delete(x)
  return set.size + regresos(d, id, today) // volver después de faltar vale doble
}
export const nivel = (n: number) => NIVELES.filter((x) => n >= x).length
export const siguiente = (n: number) => NIVELES.find((x) => n < x)

/** Días de gracia: cada siete cumplidos en los últimos 30 regalan uno, y cada omitido gasta uno. Nunca baja de cero. */
export function gracia(d: Data, id: string, today: string) {
  const w = windowOf(d, id, Array.from({ length: 30 }, (_, i) => addDays(today, i - 29)), today)
  return Math.max(0, Math.floor(w.cumplidas / 7) - w.omitidas)
}

// ── Mapa: 396 días, del 1 de diciembre de 2026 al 31 de diciembre de 2027, en 18 × 22 casillas ──
export const INICIO = '2026-12-01'
export const COLS = 18
export const FILAS = 22
export const REGIONES = [
  ['Playa del Arranque', '#d9b978'],
  ['Pradera Clara', '#9fba6b'],
  ['Encinar', '#5f8d5a'],
  ['Valle del Viento', '#b7bd72'],
  ['Lago Hondo', '#5b9bb0'],
  ['Selva Alta', '#3f7f5c'],
  ['Río de Piedra', '#7ea3a0'],
  ['Cañón Rojo', '#c0704a'],
  ['Llano de Lluvia', '#8aa7a0'],
  ['Milpa Grande', '#cfa94a'],
  ['Pueblo de Velas', '#c98457'],
  ['Monte Azul', '#6b84ad'],
  ['La Cumbre', '#a9a3bd'],
] as const
export const indice = (date: string) => Math.round((parse(date).getTime() - parse(INICIO).getTime()) / 864e5)
export const fechaDe = (i: number) => addDays(INICIO, i)
/** El camino sube en zigzag desde la playa. */
export const casilla = (i: number) => {
  const f = Math.floor(i / COLS)
  const c = i % COLS
  return { x: f % 2 ? COLS - 1 - c : c, y: FILAS - 1 - f }
}
export const enCasilla = (x: number, y: number) => {
  const f = FILAS - 1 - y
  return f * COLS + (f % 2 ? COLS - 1 - x : x)
}
export const region = (date: string) => {
  const p = parse(date)
  return (p.getFullYear() - 2026) * 12 + p.getMonth() - 11
}
export const destapadas = (d: Data, today: string) => {
  let n = 0
  for (let x = INICIO; x <= today; x = addDays(x, 1)) if (captured(d.events, x)) n++
  return n
}
