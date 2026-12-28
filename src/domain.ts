// Modelo de datos de Rebuild 2027 (esquema v2).
// Tres cosas separadas: definición del hábito, programación con historia y registros reales.

export type Goal = { kind: 'bool' } | { kind: 'sum'; target: number; unit: 'ml' } | { kind: 'choice' }

export type HabitDef = {
  name: string
  icon: string
  color: string
  goal: Goal
  measure: string
  plan: boolean
  status: 'activa' | 'pausa'
  order: number
  why?: string
  min?: string
  signal?: string
  /** Alternativa propia ante un impulso (solo Mi decisión). */
  alt?: string
}

/** Programación vigente desde `from` (incluido) hasta `to` (incluido) o sin fin. Días 0 = lunes … 6 = domingo. */
export type Schedule = { habit: string; days: number[]; time?: string; from: string; to?: string | null }

/** Un registro real. `date` es la fecha local efectiva (la noche de «anoche», aunque se capture de mañana). */
export type Ev = {
  habit: string
  date: string
  at: string
  value: number | string
  unit?: 'ml' | 'vaso' | 'min'
  source: string
  note?: string
  detail?: Record<string, unknown>
}

/** Pendiente libre de Mi día. No cuenta en Analíticos. */
/** top: una de «Las 3 de hoy». */
export type Item = { date: string; time?: string; title: string; done?: boolean; top?: boolean }

export const DEFAULT_HABITS: Record<string, HabitDef> = {
  ejercicio: { name: 'Ejercicio', icon: 'ejercicio', color: '#d92f3a', goal: { kind: 'bool' }, measure: '5 sesiones a la semana', plan: true, status: 'activa', order: 1, why: 'Que la técnica se sienta más cómoda, aunque repita el peso', min: 'Caminar 15 minutos', signal: 'Técnica más cómoda' },
  meditar: { name: 'Meditar', icon: 'meditar', color: '#0d7f92', goal: { kind: 'bool' }, measure: 'Al mediodía', plan: true, status: 'activa', order: 2, why: 'Darme una pausa antes de responder', min: 'Una sesión corta de Headspace', signal: 'Hice la pausa en una conversación real' },
  camila: { name: 'Camila', icon: 'camila', color: '#ce386e', goal: { kind: 'bool' }, measure: 'Cada día', plan: true, status: 'activa', order: 3, why: 'Estar presente con ella', min: 'Escucharla sin el cel', signal: 'Escuchar, preparar algo, cumplir y pausar' },
  decision: { name: 'Mi decisión', icon: 'decision', color: '#4d5cc9', goal: { kind: 'choice' }, measure: 'Cierre de la noche', plan: true, status: 'activa', order: 4, min: 'Un toque al cerrar el día', signal: 'Días en que mantuve mi decisión' },
  agua: { name: 'Agua', icon: 'agua', color: '#1278c1', goal: { kind: 'sum', target: 3500, unit: 'ml' }, measure: '3.5 L al día', plan: false, status: 'activa', order: 5 },
  comer: { name: 'Comer bien', icon: 'comer', color: '#468215', goal: { kind: 'choice' }, measure: 'Dentro de mi rango en MyFitnessPal', plan: false, status: 'activa', order: 6 },
  skincare: { name: 'Skincare', icon: 'skincare', color: '#c25308', goal: { kind: 'bool' }, measure: 'Mañana y noche', plan: false, status: 'activa', order: 7 },
  frances: { name: 'Francés', icon: 'frances', color: '#8547c6', goal: { kind: 'bool' }, measure: 'Una lección al día', plan: false, status: 'activa', order: 8, signal: 'Algo que pude decir en voz alta' },
  libros: { name: 'Libros', icon: 'libros', color: '#a8501c', goal: { kind: 'bool' }, measure: 'Kitchen Confidential, p. 200 de 312', plan: false, status: 'activa', order: 9 },
  diario: { name: 'Diario', icon: 'diario', color: '#56697f', goal: { kind: 'bool' }, measure: 'Libre, privado', plan: false, status: 'activa', order: 10 },
  gracias: { name: 'Agradecimientos', icon: 'gracias', color: '#9b6c00', goal: { kind: 'bool' }, measure: 'En la noche', plan: false, status: 'activa', order: 11 },
  terapia: { name: 'Terapia', icon: 'terapia', color: '#0f8263', goal: { kind: 'bool' }, measure: 'Cada 15 días', plan: false, status: 'activa', order: 12 },
  gastos: { name: 'Gastos', icon: 'gastos', color: '#a03f98', goal: { kind: 'bool' }, measure: 'Revisé mi semana en Buddy', plan: false, status: 'activa', order: 13 },
  ukelele: { name: 'Ukelele', icon: 'ukelele', color: '#855224', goal: { kind: 'bool' }, measure: '2 veces a la semana', plan: false, status: 'activa', order: 14 },
}

const EVERY = [0, 1, 2, 3, 4, 5, 6]
export const DEFAULT_SCHEDULES = (from: string): Schedule[] => [
  { habit: 'skincare', days: EVERY, time: '07:30', from },
  { habit: 'frances', days: EVERY, time: '11:00', from },
  { habit: 'meditar', days: EVERY, time: '12:30', from },
    { habit: 'ejercicio', days: [0, 1, 2, 3, 4], time: '18:30', from },
  { habit: 'camila', days: EVERY, time: '21:00', from },
  { habit: 'comer', days: EVERY, time: '21:30', from },
  { habit: 'gracias', days: EVERY, time: '22:45', from },
  { habit: 'decision', days: EVERY, time: '23:00', from },
  { habit: 'agua', days: EVERY, from },
  { habit: 'ukelele', days: [5, 6], time: '11:00', from },
  { habit: 'gastos', days: [6], time: '18:00', from },
]

// ---------- Fechas locales (nunca toISOString para fechas) ----------
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (s: string, n: number) => {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const dow = (s: string) => (parse(s).getDay() + 6) % 7
export const range = (from: string, to: string) => {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}
/** Fecha efectiva de «la noche»: antes de las 5 a. m. todavía cuenta como el día anterior. */
export const nightDate = (now = new Date()) => (now.getHours() < 5 ? addDays(iso(now), -1) : iso(now))

/** Id estable: un hábito de sí/no tiene un solo registro por día. El agua usa un id por toma. */
export const boolId = (habit: string, date: string) => `${habit}:${date}`
