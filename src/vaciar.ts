// Vaciar la cabeza: convierte texto suelto en pendientes con fecha y hora. Todo pasa en el teléfono.
import { addDays, dow, iso, parse } from './domain'

export type Suelto = { title: string; date: string; time?: string }
const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const p2 = (n: number) => String(n).padStart(2, '0')

export function interpreta(texto: string, hoy: string): Suelto[] {
  return texto
    .split(/\n|;|,(?!\d)|\.\s|\s+y luego\s+/i)
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .map((s) => uno(s, hoy))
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
