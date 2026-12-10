export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const today = () => iso(new Date())
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (s: string, n: number) => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const lastDays = (end: string, n: number) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1))
export const longDate = (s: string) =>
  parse(s).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
export const shortDate = (s: string) => parse(s).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
export const uid = () => crypto.randomUUID()
/** Noche = de 7 pm a 6:59 am. */
export const isNight = (d = new Date()) => d.getHours() >= 19 || d.getHours() < 7
export const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x])
