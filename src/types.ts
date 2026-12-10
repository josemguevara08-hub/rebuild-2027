/** Registro de un día. Un solo documento por fecha. */
export type Day = {
  // Fundamentales
  nofap: 'limpio' | 'cai'
  nofapWhen: 'mañana' | 'tarde' | 'noche'
  nofapTriggers: string[]
  phoneOut: boolean // anoche el celular durmió fuera del cuarto
  mfp: boolean // registré mi comida en MyFitnessPal
  honesty: 'total' | 'masomenos' | 'salte'
  // Extras: suman, no restan
  water: number
  exType: string
  exMin: number
  extras: string[]
  // Check-in
  mood: number
  sleepH: number
  risk: 'no' | 'si'
}
export type Night = { rating: 'bien' | 'regular' | 'dificil'; triggers: string[]; what: string; adjust: string }
export type Arrival = { done: string[] }
export type Contact = { name: string; phone: string }
export type Safety = {
  signs: string
  coping: string
  distract: string
  env: string
  reasons: string
  people: Contact[]
  pros: Contact[]
}
export type Settings = { arrivalSteps: string[]; letter: string; therapyTips: string[] }

export const DEFAULT_ARRIVAL = ['Ya sé qué voy a cenar', 'El cel se carga fuera del cuarto', 'Me cambio de ropa y tomo agua']
export const EXTRAS = [
  { key: 'meditar', label: 'Meditar' },
  { key: 'leer', label: 'Leer' },
  { key: 'journaling', label: 'Journaling' },
  { key: 'skincare', label: 'Skin care' },
  { key: 'buddy', label: 'Gastos en Buddy' },
]
export const EX_TYPES = ['Pesas', 'Cardio', 'Caminata', 'Bici', 'Movilidad', 'Otro']
export const TRIGGERS = ['cel en la cama', 'aburrimiento', 'ansiedad', 'soledad', 'cansancio', 'estrés', 'hambre', 'discusión', 'otro']
export const NOFAP_TRIGGERS = ['cel en la cama', 'aburrimiento', 'ansiedad', 'soledad', 'cansancio', 'estrés', 'redes sociales', 'otro']
