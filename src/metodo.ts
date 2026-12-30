// El método: qué le da a cada hábito más oportunidad de cumplirse, y las cuentas para ajustarlo.
// Funciones puras: mismos datos, mismo resultado.
import { addDays, dow, range } from './domain'
import { captured, isScheduled, ml, scheduleOn, status, type Data } from './metrics'

export type Plan = {
  /** Lo que ya pasa todos los días y dispara el hábito. */
  cue?: string
  /** El primer movimiento, tan chico que da pena no hacerlo. */
  paso?: string
  /** Algo que te gusta y que solo va con esto. */
  antojo?: string
  /** Ya dejaste listo el lugar. */
  listo?: boolean
  /** Ya lo leíste y es tuyo, no una sugerencia. */
  ok?: boolean
  /** Hasta esta fecha, la versión chica es la principal. */
  chicaHasta?: string
  /** El último cambio que hiciste, para ver si sirvió. */
  prueba?: { desde: string; que: string; antes: number; de: number }
}
export type Metodo = {
  cues: [string, string][]
  paso: string
  chica: string
  entorno: string
  /** Lo que se deja listo la noche anterior. */
  noche?: string
  antojo: string
  porque: string
  fuente: string
}

const HABITOS = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/'
const SI_ENTONCES = 'https://doi.org/10.1080/10463283.2024.2334563'
const REGISTRAR = 'https://eprints.whiterose.ac.uk/id/eprint/87431/'
const GYM = 'https://www.hks.harvard.edu/publications/megastudies-improve-impact-applied-behavioural-science'

export const METODO: Record<string, Metodo> = {
  ejercicio: { cues: [['Al salir del trabajo', '18:30'], ['Al despertar', '06:30'], ['Al llegar a casa', '20:15']], paso: 'Irte directo, sin pasar por casa', chica: 'Caminar 15 min', entorno: 'La maleta lista junto a la puerta', noche: 'Maleta del gym junto a la puerta', antojo: 'Un podcast que solo oyes entrenando', porque: 'Con 61 mil personas y 54 programas, el que más subió las idas al gym premiaba volver después de faltar. Por eso aquí el regreso vale doble', fuente: GYM },
  meditar: { cues: [['Antes de comer', '12:30'], ['Al despertar', '07:00'], ['Al terminar de comer', '14:45']], paso: 'Siéntate y suelta el aire una vez', chica: '1 minuto', entorno: 'Los audífonos a la mano', antojo: 'Tu lugar favorito para sentarte', porque: 'En un experimento con una app de meditar, quienes más lo pegaron a algo que ya hacían diario fueron quienes más lo sostuvieron', fuente: 'https://mhealth.jmir.org/2021/12/e32794' },
  camila: { cues: [['Al vernos o llamarnos', '21:00'], ['Al terminar de comer', '14:45'], ['Al llegar a casa', '20:15']], paso: 'Pon el cel boca abajo', chica: 'Escucharla sin el cel', entorno: 'El cel en otro cuarto mientras hablan', antojo: 'Cocinar o caminar juntos', porque: 'Juntando 52 estudios sale lo mismo: el cel en medio baja la cercanía y la satisfacción de la pareja', fuente: 'https://www.frontiersin.org/articles/10.3389/fpsyg.2025.1561159/full' },
  decision: { cues: [['Al conectar el cel para dormir', '23:00'], ['Al lavarme los dientes', '22:30']], paso: 'Conecta el cel lejos de la cama', chica: 'Un toque al cerrar', entorno: 'El cargador fuera del cuarto', noche: 'El cel, a cargar fuera de la cama', antojo: 'Un libro en su lugar', porque: 'Tener decidido de antes qué harás ayuda también con impulsos y emociones, no solo con tareas', fuente: SI_ENTONCES },
  agua: { cues: [['Una botella por momento', '']], paso: 'Dale un trago ahorita', chica: 'Un vaso', entorno: 'La botella llena y a la vista', noche: 'Botella llena para mañana', antojo: 'Con hielo o limón', porque: 'Lo simple y siempre en el mismo momento, como un vaso de agua, se vuelve automático mucho antes que lo complicado', fuente: 'https://www.ucl.ac.uk/epidemiology-health-care/research/behavioural-science-health/research/healthy-habits/science-of-habits' },
  comer: { cues: [['Después de cenar', '21:30'], ['Al terminar de comer', '14:45']], paso: 'Abre tu registro y ciérralo', chica: 'Cerrar aunque falte algo', entorno: 'MyFitnessPal en la primera pantalla del cel', antojo: 'Con un té', porque: 'Lo que ayuda es registrar. Cómo salió el día es un dato, no una calificación', fuente: REGISTRAR },
  skincare: { cues: [['Al lavarme los dientes', '07:30'], ['Al salir de bañarme', '07:15']], paso: 'Empieza por el limpiador', chica: 'Solo el primer paso', entorno: 'Los productos junto al cepillo', antojo: 'Una canción que dure la rutina', porque: 'Pegarlo a algo que ya haces, y en la mañana, da hábitos más fuertes', fuente: HABITOS },
  frances: { cues: [['A media mañana', '11:00'], ['En el trayecto', '08:15'], ['Al terminar de comer', '14:45']], paso: 'Di una frase en voz alta', chica: 'Una frase', entorno: 'Duolingo en la primera pantalla del cel', antojo: 'Una canción en francés al terminar', porque: 'Repasar con días de por medio fija más que repetir de corrido. Por eso cada frase vuelve cuando toca', fuente: 'https://link.springer.com/10.1007/s10648-020-09572-8' },
  libros: { cues: [['Al terminar de comer', '14:45'], ['Al acostarme', '22:15'], ['En el trayecto', '08:15']], paso: 'Abre el libro donde está el separador', chica: 'Una página', entorno: 'El libro sobre la almohada', noche: 'El libro sobre la almohada', antojo: 'Con un café', porque: 'Empezar con algo modesto y pegado a una rutina sube la probabilidad de que se quede', fuente: HABITOS },
  diario: { cues: [['Después de cenar', '21:45'], ['Al acostarme', '22:30'], ['Al terminar de comer', '14:45']], paso: 'Toca cómo estuvo el día', chica: 'Un toque', entorno: 'El micrófono del teclado: díctalo', antojo: 'Con una vela o un té', porque: 'Los avances que se anotan se logran más que los que solo se piensan', fuente: REGISTRAR },
  gracias: { cues: [['Al acostarme', '22:45'], ['Después de cenar', '21:30'], ['Al despertar', '07:00']], paso: 'Piensa en una cosa concreta de hoy', chica: 'Una palabra', entorno: 'La app abierta mientras cargas el cel', antojo: 'Sacar un papelito viejo del frasco', porque: 'Cuando se vuelve repetitivo puede dejar de servir. Por eso cada noche cambia la pista', fuente: 'https://link.springer.com/10.1007/s41042-023-00086-6' },
  terapia: { cues: [['Un día antes de la sesión', '']], paso: 'Escribe una sola pregunta', chica: 'Una frase', entorno: 'La próxima fecha ya puesta', antojo: 'Un café al salir', porque: 'Decidir de antes qué vas a hacer, y cuándo, sube la probabilidad de hacerlo', fuente: SI_ENTONCES },
  gastos: { cues: [['El domingo en la tarde', '18:00'], ['El domingo al desayunar', '10:30']], paso: 'Abre Buddy', chica: 'Solo capturar lo que falta', entorno: 'Buddy junto a esta app', antojo: 'Con tu café del domingo', porque: 'Revisar tu avance seguido sube la probabilidad de llegar a la meta', fuente: REGISTRAR },
  ukelele: { cues: [['Al terminar de desayunar', '11:00'], ['Al llegar a casa', '20:15']], paso: 'Sácalo y toca un acorde', chica: 'Un acorde', entorno: 'El ukelele fuera del estuche, a la vista', noche: 'Ukelele a la vista', antojo: 'La canción que más te guste', porque: 'Lo que disfrutas se sostiene más. Empieza por la parte que te gusta', fuente: HABITOS },
}
/** En estos no se insiste, no hay premio por volver ni se sugieren cambios. */
export const SIN_PRESION = ['decision', 'comer', 'terapia']

export const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
const deMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Fechas en que el hábito quedó hecho. */
const hechas = (d: Data, id: string, today: string) => {
  const s = new Set(d.events.filter((e) => e.habit === id).map((e) => e.date))
  if (id === 'agua') for (const x of s) if (status(d, id, x, today) !== 'cumplido') s.delete(x)
  return s
}

// ── Volver ──
/** Cuántas veces seguidas se saltó antes de `date`. Cero si nunca lo ha hecho o si no faltó. */
export function faltas(d: Data, id: string, date: string, today: string, set = hechas(d, id, today)) {
  let n = 0
  for (let x = addDays(date, -1), k = 0; k < 30; x = addDays(x, -1), k++) {
    if (set.has(x)) return n
    if (isScheduled(d.schedules, id, x)) n++
  }
  return 0
}
/** Días en que volvió después de faltar. Cada uno le suma un día extra a su objeto. */
export function regresos(d: Data, id: string, today: string) {
  if (SIN_PRESION.includes(id)) return 0
  const set = hechas(d, id, today)
  let n = 0
  for (const x of set) if (faltas(d, id, x, today, set) > 0) n++
  return n
}

// ── Arraigo: qué tan cerca está de salir solo ──
/** Curva de rendimientos decrecientes: las primeras repeticiones suman más y faltar un día casi no resta. Unas 66 repeticiones llegan al 95 %. */
export function arraigo(d: Data, id: string, today: string) {
  const set = hechas(d, id, today)
  if (!set.size) return { v: 0, n: 0 }
  const first = [...set].sort()[0]
  let v = 0
  for (const x of range(first > addDays(today, -400) ? first : addDays(today, -400), today)) {
    if (set.has(x)) v += (1 - v) * 0.045
    else if (x < today && isScheduled(d.schedules, id, x) && captured(d.events, x)) v *= 0.99
  }
  return { v, n: set.size }
}
export const ETAPA = (v: number) => (v === 0 ? 'Por sembrar' : v < 0.25 ? 'Semilla' : v < 0.55 ? 'Brote' : v < 0.85 ? 'Agarrando raíz' : 'Casi sale solo')

// ── La fila: una cosa a la vez ──
export type Turno = { habit: string; half?: 'am' | 'pm'; time: string; ya: boolean; vuelve: number }
export type Fila = { turnos: Turno[]; hechos: number; total: number }
type Pide = { habit: string; time: string; half?: 'am' | 'pm'; hecho: boolean }
/** Ordena lo que falta: primero lo que toca a esta hora, luego lo atrasado de tu plan y al final lo que viene. De noche ya no se persigue lo del día. */
export function fila(d: Data, date: string, today: string, now: string, pide: Pide[], o: { luego?: Record<string, string>; saltos?: string[]; botella?: number } = {}): Fila {
  const m = min(now)
  const noche = m >= 21 * 60 || m < 5 * 60
  const vivos = pide.filter((p) => !p.hecho && !o.saltos?.includes(p.habit))
  const out = vivos
    // Gastos calla desde las 8 p. m.
    .filter((p) => !(p.habit === 'gastos' && (m >= 20 * 60 || m < 5 * 60)))
    .filter((p) => !(noche && min(p.time) < 18 * 60 && p.habit !== 'comer') && !(noche && p.habit === 'ejercicio') && !(o.luego?.[p.habit] && o.luego[p.habit] > now))
    .map((p) => {
      const at = o.luego?.[p.habit] || p.time
      const pasa = m < 5 * 60 ? 999 : m - min(at)
      return { p, at, pasa, ya: pasa >= -45, plan: d.habits[p.habit]?.plan }
    })
    .sort((a, b) => {
      if (a.ya !== b.ya) return a.ya ? -1 : 1
      if (!a.ya) return a.at.localeCompare(b.at)
      const A = a.pasa <= 120
      const B = b.pasa <= 120
      if (A !== B) return A ? -1 : 1
      if (a.plan !== b.plan) return a.plan ? -1 : 1
      return A ? b.pasa - a.pasa : a.pasa - b.pasa
    })
    .map(({ p, at, ya }): Turno => ({ habit: p.habit, half: p.half, time: at, ya, vuelve: SIN_PRESION.includes(p.habit) ? 0 : faltas(d, p.habit, date, today) }))
  // El agua entra cuando vas una botella atrás de tu ritmo, y nunca de noche
  const meta = 3500
  const ritmo = Math.min(1, Math.max(0, (m - 8 * 60) / (12 * 60))) * meta
  const bot = o.botella ?? 700
  if (d.habits.agua?.status === 'activa' && !noche && m < 20 * 60 && !o.saltos?.includes('agua') && !(o.luego?.agua && o.luego.agua > now) && ritmo - ml(d.events, date) >= bot * 0.6) {
    const t: Turno = { habit: 'agua', time: now, ya: true, vuelve: 0 }
    const i = out.findIndex((x) => !x.ya)
    out.splice(out[0]?.ya ? 1 : i < 0 ? out.length : i, 0, t)
  }
  return { turnos: out, hechos: pide.filter((p) => p.hecho).length, total: pide.length }
}

// ── Agua: cinco momentos en vez de un número lejano ──
export const TRAGOS = ['Al despertar', 'A media mañana', 'Con la comida', 'A media tarde', 'Al llegar a casa']
export const trago = (n: number, total: number) => TRAGOS[Math.min(TRAGOS.length - 1, Math.round((n / Math.max(1, total - 1)) * (TRAGOS.length - 1)))]

// ── Francés: cada frase vuelve cuando toca ──
const SALTOS_F = [1, 3, 7, 16, 35]
export type Dicha = { text: string; date: string; casi?: boolean }
/** Primero las que ya tocan, de la más atrasada a la más reciente; luego las nuevas; al final las que aún no tocan. */
export function mazo<T extends [string, string]>(frases: T[], dichas: Dicha[], date: string): { f: T; toca: boolean; nueva: boolean }[] {
  const por = new Map<string, Dicha[]>()
  for (const x of dichas) if (x.date <= date) por.set(x.text, [...(por.get(x.text) ?? []), x])
  return frases
    .map((f, i) => {
      const h = (por.get(f[0]) ?? []).sort((a, b) => a.date.localeCompare(b.date))
      if (!h.length) return { f, i, toca: false, nueva: true, due: '' }
      let k = 0
      for (const x of h) k = x.casi ? 0 : k + 1
      const due = addDays(h[h.length - 1].date, k ? SALTOS_F[Math.min(k, SALTOS_F.length) - 1] : 1)
      return { f, i, toca: due <= date, nueva: false, due }
    })
    .sort((a, b) => Number(b.toca) - Number(a.toca) || (a.toca ? a.due.localeCompare(b.due) : Number(b.nueva) - Number(a.nueva) || a.due.localeCompare(b.due) || a.i - b.i))
    .map(({ f, toca, nueva }) => ({ f, toca, nueva }))
}

// ── Ajustar: un solo cambio, según por qué no salió ──
export const MOTIVOS = { olvido: 'Se me olvidó', tiempo: 'No me dio tiempo', cansancio: 'Estaba cansado', ganas: 'No se me antojó', noaplica: 'Hoy no tocaba' } as const
export type Motivo = keyof typeof MOTIVOS
export type Salto = { habit: string; date: string; por: Motivo }
export type Ajuste = { habit: string; accion: 'ancla' | 'hora' | 'chica' | 'antojo' | 'dias' | 'firme'; titulo: string; detalle: string; time?: string; hechos: number; de: number }

/** Hora a la que de verdad lo registra, cuando lo registra el mismo día. */
export function horaReal(d: Data, id: string, desde: string) {
  const hs = d.events
    .filter((e) => e.habit === id && e.date >= desde && e.at)
    .flatMap((e) => {
      const x = new Date(e.at)
      const f = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
      return f === e.date ? [x.getHours() * 60 + x.getMinutes()] : []
    })
    .sort((a, b) => a - b)
  return hs.length >= 4 ? deMin(Math.round(hs[Math.floor(hs.length / 2)] / 15) * 15 % 1440) : undefined
}
/** Días cerrados en que tocaba y hubo registro de algo: los demás no dicen nada del hábito. */
export function cuenta(d: Data, id: string, desde: string, hasta: string, today: string) {
  let h = 0
  let de = 0
  for (const x of range(desde, hasta)) {
    if (x >= today || !isScheduled(d.schedules, id, x)) continue
    const s = status(d, id, x, today)
    if (s === 'sin_registro') continue
    de++
    if (s === 'cumplido' || s === 'parcial') h++
  }
  return { hechos: h, de }
}
const mayus = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
export function ajuste(d: Data, id: string, saltos: Salto[], today: string, plan: Plan = {}): Ajuste | null {
  const h = d.habits[id]
  if (!h || h.status !== 'activa' || SIN_PRESION.includes(id) || id === 'agua') return null
  // Mientras una prueba lleva menos de una semana, no se mueve otra cosa
  if (plan.prueba && addDays(plan.prueba.desde, 7) > today) return null
  const desde = addDays(today, -14)
  const { hechos, de } = cuenta(d, id, desde, today, today)
  if (de < 4) return null
  const base = { habit: id, hechos, de }
  const nom = id === 'camila' ? 'tu rato con Camila' : h.name
  const rate = hechos / de
  const s = scheduleOn(d.schedules, id, today)
  const real = horaReal(d, id, desde)
  if (rate >= 0.6) {
    if (real && s?.time && id !== 'skincare' && Math.abs(min(real) - min(s.time)) >= 75) return { ...base, accion: 'hora', time: real, titulo: `${mayus(nom)} te sale cerca de las ${real}`, detalle: `Lo tienes a las ${s.time}. Ponlo donde de verdad pasa` }
    return rate >= 0.85 && de >= 8 ? { ...base, accion: 'firme', titulo: `${mayus(nom)} va firme`, detalle: 'No le muevas nada' } : null
  }
  const c = new Map<Motivo, number>()
  for (const x of saltos) if (x.habit === id && x.date >= desde) c.set(x.por, (c.get(x.por) ?? 0) + 1)
  const por = [...c].sort((a, b) => b[1] - a[1])[0]?.[0]
  if (por === 'tiempo') return { ...base, accion: 'chica', titulo: `Una semana de ${nom} en chico`, detalle: `Lo que más anotaste fue que no te dio tiempo. ${METODO[id].chica} y ya cuenta` }
  if (por === 'cansancio') return { ...base, accion: 'ancla', titulo: `Mueve ${nom} a una hora con más pila`, detalle: 'Lo que más anotaste fue cansancio. Pégalo a algo más temprano' }
  if (por === 'ganas') return { ...base, accion: 'antojo', titulo: `Junta ${nom} con algo que te guste`, detalle: `Lo que más anotaste fue que no se te antojó. Por ejemplo: ${METODO[id].antojo.toLowerCase()}` }
  if (por === 'noaplica') return { ...base, accion: 'dias', titulo: `Quítale días a ${nom}`, detalle: 'Varias veces no tocaba. Deja solo los días que sí' }
  if (!por && real && s?.time && id !== 'skincare' && Math.abs(min(real) - min(s.time)) >= 75) return { ...base, accion: 'hora', time: real, titulo: `${mayus(nom)} te sale cerca de las ${real}`, detalle: `Lo tienes a las ${s.time}. Ponlo donde de verdad pasa` }
  return { ...base, accion: 'ancla', titulo: `Cambia lo que dispara ${nom}`, detalle: por ? 'Lo que más anotaste fue que se te olvidó. Pégalo a algo que nunca te saltas' : 'Está saliendo menos de la mitad. Pégalo a algo que nunca te saltas' }
}
/** El ajuste que más vale la pena: primero tu plan, luego el que menos sale. Uno solo. */
export function elAjuste(d: Data, saltos: Salto[], today: string, planes: Record<string, Plan>) {
  return Object.keys(METODO)
    .map((id) => ajuste(d, id, saltos, today, planes[id]))
    .filter((x): x is Ajuste => !!x && x.accion !== 'firme')
    .sort((a, b) => Number(d.habits[b.habit].plan) - Number(d.habits[a.habit].plan) || a.hechos / a.de - b.hechos / b.de)[0]
}
/** ¿Sirvió el último cambio? Se responde a los siete días. */
export function prueba(d: Data, id: string, plan: Plan, today: string) {
  const p = plan.prueba
  if (!p || addDays(p.desde, 7) > today) return null
  const r = cuenta(d, id, p.desde, today, today)
  return r.de >= 3 ? { ...p, ...r, mejor: r.hechos / r.de > p.antes / Math.max(1, p.de) } : null
}

// ── Recordatorio en tu calendario. Sin nombre del hábito: se ve en la pantalla bloqueada ──
const BY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
export function recordatorio(days: number[], time: string, today: string) {
  let d0 = today
  while (!days.includes(dow(d0))) d0 = addDays(d0, 1)
  const f = (t: string) => `${d0.replace(/-/g, '')}T${t.replace(':', '')}00`
  const fin = deMin(Math.min(1439, min(time) + 15))
  const rule = `RRULE:FREQ=WEEKLY;BYDAY=${days.map((x) => BY[x]).join(',')}`
  return {
    ics: ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rebuild 2027//ES', 'BEGIN:VEVENT', `UID:${d0}-${time}-${days.join('')}@rebuild`, `DTSTAMP:${f(time)}Z`, `DTSTART:${f(time)}`, `DTEND:${f(fin)}`, rule, 'SUMMARY:Un momento para mí', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Un momento para mí', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'),
    google: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Un momento para mí')}&dates=${f(time)}/${f(fin)}&recur=${encodeURIComponent(rule)}`,
  }
}
