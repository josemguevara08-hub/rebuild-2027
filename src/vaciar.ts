// Vaciar la cabeza: convierte texto suelto en pendientes con fecha y hora. Todo pasa en el teléfono.
import { addDays, dow, iso, parse } from './domain'

/** Algo que ya hiciste y que se registra en su hábito. */
export type Log = { habit: string; n?: number; u?: 'ml' | 'botella' | 'vaso' | 'min' | 'pag' | 'hasta'; foco?: string[]; half?: 'am' | 'pm'; texto?: string }
export type Suelto = { title: string; date: string; time?: string; log?: Log }
const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const p2 = (n: number) => String(n).padStart(2, '0')

const NUM: Record<string, number> = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, media: 0.5, medio: 0.5 }
const N = '(\\d+(?:[.,]\\d+)?|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|media|medio)'
const num = (x?: string) => (x ? (NUM[x] ?? Number(x.replace(',', '.'))) : undefined)
/** Solo reconoce lo dicho en pasado: «leí 10 páginas» se registra, «leer 10 páginas» queda pendiente. */
function hecho(raw: string, hoy: string): Suelto | null {
  const s = plano(raw).toLowerCase()
  const has = (re: RegExp) => re.exec(s)
  const g = (re: string) => num(new RegExp(re).exec(s)?.[1])
  const date = /\bayer\b/.test(s) ? addDays(hoy, -1) : hoy
  const out = (title: string, log: Log): Suelto => ({ title, date, log })
  let m: RegExpExecArray | null
  if ((m = has(/^(?:hoy )?(?:gracias por|agradezco(?: por)?|agradecido por)\s+(.+)/))) {
    const t = raw.normalize('NFC').slice(-m[1].length)
    return out('Agradecimientos', { habit: 'gracias', texto: t[0].toUpperCase() + t.slice(1) })
  }
  if (has(/\bdormi\b/)) {
    const h = g(`dormi (?:como |unas |solo )*${N}`)
    if (h && h <= 16) return out('Sueño', { habit: 'sueno', n: h + (/y media\b/.test(s) ? 0.5 : 0) })
  }
  if (has(/\b(?:tome|bebi|acabe|termine)\b/) && has(/\b(?:agua|botellas?|vasos?)\b/)) {
    const l = g(`${N}\\s*(?:l|litros?)\\b`)
    const ml = g(`${N}\\s*(?:ml|mililitros)\\b`)
    if (ml || l) return out('Agua', { habit: 'agua', n: Math.round(ml ?? l! * 1000), u: 'ml' })
    const b = g(`${N}\\s+botellas?`)
    const v = g(`${N}\\s+vasos?`)
    return out('Agua', v ? { habit: 'agua', n: v, u: 'vaso' } : { habit: 'agua', n: b ?? 1, u: 'botella' })
  }
  if (has(/\blei\b/)) {
    const hasta = g('hasta la (?:pagina |p\\.? ?)?(\\d+)')
    if (hasta) return out('Libros', { habit: 'libros', n: hasta, u: 'hasta' })
    const p = g(`lei (?:como |unas )*${N} paginas?`)
    if (p) return out('Libros', { habit: 'libros', n: p, u: 'pag' })
    const min = g(`${N} min`)
    return out('Libros', { habit: 'libros', ...(min ? { n: min, u: 'min' as const } : {}) })
  }
  if (has(/\b(?:medite|respire)\b/)) {
    const min = g(`${N} min`)
    return out('Meditar', { habit: 'meditar', ...(min ? { n: min, u: 'min' as const } : {}) })
  }
  if (has(/\bcamine\b/)) return out('Ejercicio, mínima', { habit: 'ejercicio', n: g(`${N} min`) ?? 15, u: 'min' })
  if (has(/\b(?:entrene|fui al gym|hice (?:ejercicio|pesas|gym))\b/)) {
    const foco = ['Pecho', 'Espalda', 'Pierna', 'Hombro', 'Brazo', 'Cardio'].filter((f) => s.includes(f.toLowerCase()))
    return out('Ejercicio', { habit: 'ejercicio', foco })
  }
  if (has(/\b(?:hice|termine|practique)\b.*\b(?:duolingo|frances)\b/)) return out('Francés', { habit: 'frances' })
  if (has(/\b(?:toque|practique)\b.*\buk[eu]lele\b/)) {
    const min = g(`${N} min`)
    return out('Ukelele', { habit: 'ukelele', ...(min ? { n: min, u: 'min' as const } : {}) })
  }
  if (has(/\b(?:hice|termine)\b.*\b(?:skincare|rutina de (?:la )?(?:manana|noche))\b/)) return out('Skincare', { habit: 'skincare', ...(/noche/.test(s) ? { half: 'pm' as const } : /manana/.test(s) ? { half: 'am' as const } : {}) })
  return null
}

/** hoy: el día que estás viendo. real: el día de verdad; lo ya hecho nunca se registra en el futuro. */
export function interpreta(texto: string, hoy: string, real = hoy): Suelto[] {
  return texto
    .split(/\n|;|,(?!\d)|\.\s|\s+y luego\s+/i)
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .map((s) => hecho(s, hoy > real ? real : hoy) ?? uno(s, hoy))
}
function uno(raw: string, hoy: string): Suelto {
  // NFC: cada letra acentuada ocupa un lugar, igual que en la versión sin acentos
  let s = raw.normalize('NFC')
  let date = hoy
  let time: string | undefined
  const quita = (re: RegExp, f: (m: RegExpExecArray) => boolean | void) => {
    const m = re.exec(plano(s).toLowerCase())
    if (m && f(m) !== false) s = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`
    return !!m
  }
  // Hora primero, para que «de la mañana» no se lea como el día siguiente
  const hora = (h: number, m: number, t?: string) => {
    if (h > 23 || m > 59) return false
    if (t && /^(p|tarde|noche)/.test(t) && h < 12) h += 12
    else if (t && /^(a|manana|madrugada)/.test(t) && h === 12) h = 0
    else if (!t && h >= 1 && h <= 7) h += 12
    time = `${p2(h)}:${p2(m)}`
  }
  const T = '(a\\.?m\\.?|p\\.?m\\.?|(?:de|en|por) la (?:manana|tarde|noche|madrugada))'
  const limpio = (x?: string) => x?.replace(/^(de|en|por) la /, '')
  quita(new RegExp(`\\ba las? (\\d{1,2})(?::(\\d{2}))?(?:\\s*${T}(?![a-z]))?`), (m) => hora(+m[1], +(m[2] ?? 0), limpio(m[3]))) ||
    quita(new RegExp(`\\b(\\d{1,2})(?::(\\d{2}))?\\s*${T}(?![a-z])`), (m) => hora(+m[1], +(m[2] ?? 0), limpio(m[3]))) ||
    quita(/\b(\d{1,2}):(\d{2})\b/, (m) => hora(+m[1], +m[2], +m[1] > 7 ? 'x' : undefined)) ||
    quita(/\b(?:al? )?mediodia\b/, () => void (time = '12:00')) ||
    quita(/\b(?:en|por) la (manana|tarde|noche)\b/, (m) => void (time = { manana: '09:00', tarde: '16:00', noche: '20:00' }[m[1]]))
  const wd = new RegExp(`\\b(?:el |este |proximo )*(${DIAS.join('|')})\\b`)
  quita(new RegExp(`\\b(?:el )?(\\d{1,2}) de (${MESES.join('|')})\\b`), (m) => {
    const h = parse(hoy)
    let x = new Date(h.getFullYear(), MESES.indexOf(m[2]), +m[1])
    if (x.getDate() !== +m[1]) return false
    if (iso(x) < hoy) x = new Date(h.getFullYear() + 1, MESES.indexOf(m[2]), +m[1])
    date = iso(x)
  }) ||
    quita(/\bpasado manana\b/, () => void (date = addDays(hoy, 2))) ||
    quita(/\bmanana\b/, () => void (date = addDays(hoy, 1))) ||
    quita(/\bhoy\b/, () => {}) ||
    quita(wd, (m) => void (date = addDays(hoy, (DIAS.indexOf(m[1]) - dow(hoy) + 7) % 7 || 7)))
  const title = s.replace(/\s+/g, ' ').trim().replace(/^(y|que)\s+/i, '')
  return { title: title ? title[0].toUpperCase() + title.slice(1) : raw, date, time }
}
