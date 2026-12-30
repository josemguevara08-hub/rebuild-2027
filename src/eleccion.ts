// Gastos: qué hago con lo que vi en Buddy. Una elección por periodo, en tus palabras y sin montos. Funciones puras.
import { addDays, dow, iso, parse, range } from './domain'

export type TipoPeriodo = 'semana' | 'quincena' | 'mes' | 'propio'
export type Periodo = { tipo: TipoPeriodo; desde: string; hasta: string }
export type Respuesta = 'si' | 'no'
export type Sirvio = 'si' | 'medias' | 'no' | 'sinprobar'
export type Sigue = 'repito' | 'ajusto' | 'dejo'
export type Eleccion = Periodo & {
  /** Repetir algo que conviene o cambiar algo. Gastar en lo que importa también se repite. */
  modo: 'repetir' | 'cambiar'
  /** Tal cual lo escribiste. Nunca se reescribe. */
  texto: string
  /** Lo que quieres leer ese día. Sin esto se muestra `texto`. */
  pregunta?: string
  dias: string[]
  hora: string
  at: string
  respuestas?: Record<string, Respuesta>
  /** Cómo decía antes de cada cambio. */
  antes?: { at: string; texto: string }[]
  /** La elección anterior de la que viene. */
  viene?: string
  cierre?: { date: string; sirvio: Sirvio; sigue: Sigue; nota?: string }
}
export type Fila<T> = { id: string; data: T }

/** Desde las 8 p. m. nada se asoma. */
export const SILENCIO = '20:00'
export const enSilencio = (hora: string) => hora >= SILENCIO || hora < '05:00'

// ── Periodos: los mismos cortes que uses en Buddy, o las fechas que quieras ──
const fin = (y: number, m: number) => new Date(y, m + 1, 0).getDate()
const f = (y: number, m: number, d: number) => iso(new Date(y, m, d))
export function periodo(tipo: TipoPeriodo, date: string): Periodo {
  const p = parse(date)
  const [y, m, d] = [p.getFullYear(), p.getMonth(), p.getDate()]
  if (tipo === 'mes') return { tipo, desde: f(y, m, 1), hasta: f(y, m, fin(y, m)) }
  if (tipo === 'quincena') return d <= 15 ? { tipo, desde: f(y, m, 1), hasta: f(y, m, 15) } : { tipo, desde: f(y, m, 16), hasta: f(y, m, fin(y, m)) }
  const lun = addDays(date, -dow(date))
  return { tipo, desde: lun, hasta: addDays(lun, 6) }
}
/** El que sigue: empieza al otro día y dura lo mismo. */
export function siguiente(p: Periodo): Periodo {
  const desde = addDays(p.hasta, 1)
  if (p.tipo === 'propio' || p.tipo === 'semana') return { tipo: p.tipo, desde, hasta: addDays(desde, range(p.desde, p.hasta).length - 1) }
  return { ...periodo(p.tipo, desde), desde }
}
/** Para elegir hoy: el periodo en curso, o el que viene si hoy termina. */
export function paraElegir(tipo: TipoPeriodo, hoy: string): Periodo {
  const p = periodo(tipo === 'propio' ? 'semana' : tipo, hoy)
  return p.hasta === hoy ? siguiente(p) : p
}
/** Los mismos días en otro periodo: el segundo viernes sigue siendo el segundo viernes. */
export function muda(dias: string[], de: Periodo, a: Periodo): string[] {
  const nth = (p: Periodo, x: string) => range(p.desde, p.hasta).filter((y) => dow(y) === dow(x))
  return dias.flatMap((x) => {
    const y = nth(a, x)[nth(de, x).indexOf(x)]
    return y ? [y] : []
  })
}

// ── Qué hay vivo ──
const nueva = (a: Fila<Eleccion>, b: Fila<Eleccion>) => b.data.at.localeCompare(a.data.at)
/** La que sigue abierta. Una a la vez. */
export const abierta = (xs: Fila<Eleccion>[]) => [...xs].sort(nueva).find((x) => !x.data.cierre)
export const cerradas = (xs: Fila<Eleccion>[]) => xs.filter((x) => x.data.cierre).sort(nueva)
/** Su último día ya se puede decir si sirvió. */
export const porCerrar = (e: Eleccion, hoy: string) => !e.cierre && hoy >= e.hasta
export const leer = (e: Eleccion) => e.pregunta?.trim() || e.texto

/** Lo que pediste recordar ese día, cerrado o no: el camino lo enseña a su hora. */
export const delDia = (xs: Fila<Eleccion>[], date: string) => xs.filter((x) => x.data.dias.includes(date) && (!x.data.cierre || !!x.data.respuestas?.[date]))
/** Lo que toca ahorita: llegó su hora, no has contestado y no es de noche. */
export function toca(xs: Fila<Eleccion>[], date: string, ahora: string, luego: Record<string, string> = {}) {
  if (enSilencio(ahora)) return undefined
  return delDia(xs, date).find((x) => !x.data.cierre && !x.data.respuestas?.[date] && (luego[x.id] || x.data.hora) <= ahora)
}
/** Cambiar una elección: guarda cómo decía y vuelve a preguntar solo de hoy en adelante. */
export function cambia(e: Eleccion, n: Pick<Eleccion, 'modo' | 'texto' | 'pregunta' | 'dias' | 'hora' | 'tipo' | 'desde' | 'hasta'>, hoy: string, at: string): Eleccion {
  const otra = leer(e) !== leer({ ...e, ...n }) || e.texto !== n.texto || e.hora !== n.hora || e.dias.join() !== n.dias.join()
  return {
    ...e,
    ...n,
    ...(otra && e.respuestas ? { respuestas: Object.fromEntries(Object.entries(e.respuestas).filter(([x]) => x < hoy)) } : {}),
    ...(e.texto !== n.texto ? { antes: [...(e.antes ?? []), { at, texto: e.texto }] } : {}),
  }
}
/** Una revisión por semana, de lunes a domingo. Editar después no agrega otra. */
export const revisada = <T extends { habit: string; date: string }>(events: T[], date: string) => {
  const lun = addDays(date, -dow(date))
  return events.find((e) => e.habit === 'gastos' && e.date >= lun && e.date <= addDays(lun, 6))
}
/** Lo que ya te sirvió, en tus palabras, para volver a elegirlo. */
export const sirvieron = (xs: Fila<Eleccion>[]) => [...new Map(cerradas(xs).filter((x) => x.data.cierre!.sirvio === 'si').map((x) => [x.data.texto, x])).values()]

/** Recordatorio de calendario para fechas sueltas. Sin decir de qué: se ve en la pantalla bloqueada. */
export function avisoFechas(dias: string[], hora: string) {
  const t = (d: string, h: string) => `${d.replace(/-/g, '')}T${h.replace(':', '')}00`
  const m = Math.min(1439, Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3)) + 15)
  const hasta = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
  return {
    ics: ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rebuild 2027//ES', ...dias.flatMap((d) => ['BEGIN:VEVENT', `UID:${d}-${hora}-g@rebuild`, `DTSTAMP:${t(d, hora)}Z`, `DTSTART:${t(d, hora)}`, `DTEND:${t(d, hasta)}`, 'SUMMARY:Un momento para mí', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Un momento para mí', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n'),
    google: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Un momento para mí')}&dates=${t(dias[0], hora)}/${t(dias[0], hasta)}`,
  }
}
