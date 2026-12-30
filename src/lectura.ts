// Leer mejor: tu ritmo por libro, lo que se te queda y cuándo conviene acelerar. Funciones puras.
import { mazo } from './metodo'

/** Una sesión de lectura. `claro`: 0 me perdí, 1 más o menos, 2 claro. */
export type Sesion = { libro: string; date: string; at: string; seg: number; desde: number; paginas: number; claro?: 0 | 1 | 2; rapido?: boolean }
/** Cómo te fue al recordar: `text` es el id de lo que escribiste. */
export type Repaso = { text: string; date: string; at: string; extra?: string }

const util = (s: Sesion) => s.paginas > 0 && s.seg >= 30
export const delLibro = (xs: Sesion[], libro: string) => xs.filter((s) => s.libro === libro && util(s)).sort((a, b) => a.at.localeCompare(b.at))
/** Segundos por página juntando sesiones: una sesión corta pesa poco y no mueve el número. */
export const porPagina = (xs: Sesion[]) => {
  const p = xs.reduce((a, s) => a + s.paginas, 0)
  return p ? xs.reduce((a, s) => a + s.seg, 0) / p : 0
}
/** Tu ritmo de ahora: las últimas cinco de este libro. Entre libros no se compara, porque la página no mide lo mismo. */
export const ritmo = (xs: Sesion[], libro: string) => porPagina(delLibro(xs, libro).slice(-5))
/** Cómo empezaste y cómo vas en este libro. Con menos de seis sesiones todavía no dice nada. */
export function cambio(xs: Sesion[], libro: string) {
  const l = delLibro(xs, libro)
  return l.length < 6 ? null : { antes: porPagina(l.slice(0, 3)), ahora: porPagina(l.slice(-3)) }
}
export const mmss = (s: number) => {
  const t = Math.round(s)
  return t < 60 ? `${t} s` : `${Math.floor(t / 60)} min${t % 60 ? ` ${t % 60} s` : ''}`
}

/** De lo que intentaste recordar, cuánto volvió. A medias vale medio. */
export function recuerdo(rs: Repaso[], n = 8) {
  const u = [...rs].sort((a, b) => a.at.localeCompare(b.at)).slice(-n)
  return { de: u.length, v: u.length ? u.reduce((a, r) => a + (r.extra === 'si' ? 1 : r.extra === 'medias' ? 0.5 : 0), 0) / u.length : 0 }
}
/** Lo que hoy toca recordar: vuelve al día siguiente y luego a los 3, 7, 16 y 35 días si te acordaste. */
export function tocan(notas: { id: string; date: string }[], rs: Repaso[], hoy: string) {
  const dichas = [...notas.map((n) => ({ text: n.id, date: n.date })), ...rs.map((r) => ({ text: r.text, date: r.date, casi: r.extra !== 'si' }))]
  return mazo(notas.map((n) => [n.id, ''] as [string, string]), dichas, hoy)
    .filter((x) => x.toca)
    .map((x) => x.f[0])
}

export const RAPIDO = 0.95 // el ritmo de prueba: 5 % menos tiempo por página
export type Consejo = { modo: 'base' | 'sube' | 'quieto' | 'baja'; titulo: string; detalle: string }
/** Primero que se entienda y se quede; la velocidad se toca solo cuando eso ya está. */
export function consejo(xs: Sesion[], rs: Repaso[], libro: string): Consejo {
  const u = delLibro(xs, libro).filter((s) => s.claro !== undefined).slice(-3)
  if (u.length < 3) {
    const f = 3 - u.length
    return { modo: 'base', titulo: f === 1 ? 'Falta una sesión para conocer tu ritmo' : `Faltan ${f} sesiones para conocer tu ritmo`, detalle: 'Lee como siempre, sin apurarte. Ese es tu punto de partida' }
  }
  const claras = u.filter((s) => s.claro === 2).length
  if (u[2].claro === 0 || claras < 2) return { modo: 'baja', titulo: 'Primero que se entienda', detalle: 'Tus últimas lecturas quedaron menos claras. Baja el paso, y cada 10 páginas cierra el libro y di de qué iba' }
  const r = recuerdo(rs)
  if (r.de >= 4 && r.v < 0.5) return { modo: 'quieto', titulo: 'Quédate en este ritmo', detalle: 'Lo entiendes, pero se te está yendo. Al terminar, escribe dos ideas sin ver el libro' }
  if (claras < 3) return { modo: 'quieto', titulo: 'Quédate en este ritmo', detalle: 'Con tres lecturas claras seguidas pruebas un poco más rápido' }
  const s = ritmo(xs, libro)
  return { modo: 'sube', titulo: 'Ya puedes probar un poco más rápido', detalle: `10 páginas en ${mmss(s * RAPIDO * 10)}, en lugar de ${mmss(s * 10)}. Si se vuelve confuso, regresas` }
}
