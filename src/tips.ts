// Tips: no salen al azar. Se eligen según lo que registraste.
import type { Day, Night } from './types'

export type Tip = { text: string; source: string }

const SENECA: Tip[] = [
  { text: 'Mientras aplazamos las cosas, la vida pasa.', source: 'Séneca, Cartas a Lucilio' },
  { text: 'Sufrimos más en la imaginación que en la realidad.', source: 'Séneca, Cartas a Lucilio' },
  { text: 'No es que tengamos poco tiempo, sino que perdemos mucho.', source: 'Séneca, Sobre la brevedad de la vida' },
  { text: 'Ningún viento es favorable para quien no sabe a qué puerto se dirige.', source: 'Séneca, Cartas a Lucilio' },
  { text: 'Cuenta cada día como una vida aparte.', source: 'Séneca, Cartas a Lucilio' },
  { text: 'No son las cosas las que nos perturban, sino lo que opinamos de ellas.', source: 'Epicteto, Enquiridión' },
]
const MORNING: Tip = {
  text: 'Al amanecer, cuando te cueste levantarte, piensa: me levanto para hacer el trabajo de un ser humano.',
  source: 'Marco Aurelio, Meditaciones',
}
const YBOP: Tip[] = [
  { text: 'El impulso sube y baja como una ola. No tienes que ganarle, solo no alimentarlo.', source: 'Idea de Your Brain on Porn' },
  { text: 'El detonante casi nunca es el deseo: es el contexto. Cama, cel y aburrimiento juntos son la receta.', source: 'Idea de Your Brain on Porn' },
  { text: 'Fantasear o "solo ver tantito" también alimenta el circuito. Cortar la señal es parte del reinicio.', source: 'Idea de Your Brain on Porn' },
  { text: 'Tu cerebro se recablea con tiempo, no con fuerza de voluntad de un día. Cada día limpio cuenta.', source: 'Idea de Your Brain on Porn' },
]
const MINE: Tip[] = [
  { text: 'No intentaré ser mejor. Seré mejor.', source: 'Tu frase' },
  { text: 'HAGO → REVISO → CIERRO.', source: 'Tu frase' },
  { text: 'No me abandonaré.', source: 'Tu frase' },
  { text: 'Aprenderé de mis errores hasta ser mejor, no hasta ser perfecto.', source: 'Tu frase' },
  { text: 'La disciplina es una forma de amor, no un castigo.', source: 'Tu frase' },
  { text: 'Mi vida vale más que una mala etapa.', source: 'Tu frase' },
]

const pick = <T,>(xs: T[], seed: number) => xs[Math.abs(seed) % xs.length]

export type TipContext = {
  date: string
  hour: number
  lastNight?: Partial<Night>
  yesterday?: Partial<Day>
  clean30: number
  daysNoExercise: number
  therapyTips: string[]
}

/** Devuelve una intro con slang + el tip. La intro explica por qué sale este tip. */
export function tipFor(c: TipContext): { why: string; tip: Tip } {
  const seed = Number(c.date.replaceAll('-', ''))
  if (c.yesterday?.nofap === 'cai')
    return { why: 'Ayer caíste. Vale madre, no pasa nada, pero aprende de eso:', tip: pick(YBOP, seed) }
  if (c.lastNight?.triggers?.includes('cel en la cama'))
    return {
      why: 'Anoche el cel en la cama te volvió a chingar. Hoy el cel duerme fuera, sin discusión:',
      tip: YBOP[1],
    }
  if (c.lastNight?.rating === 'dificil') return { why: 'Anoche estuvo culero. Hoy no se arregla todo, solo lo de hoy:', tip: pick(SENECA, seed) }
  if (c.daysNoExercise >= 3)
    return {
      why: `Llevas ${c.daysNoExercise} días sin mover el cuerpo, carnal. No hace falta el entrenamiento perfecto: 15 minutos de caminata cuentan.`,
      tip: SENECA[0],
    }
  if (c.therapyTips.length && seed % 3 === 0) return { why: 'Esto lo trabajaste en terapia, no lo olvides:', tip: { text: pick(c.therapyTips, seed), source: 'Terapia' } }
  if (c.hour < 10) return { why: 'Buenos días. Para levantarte:', tip: MORNING }
  const all = [...SENECA, ...MINE, ...YBOP]
  return { why: c.clean30 >= 20 ? 'Vas chingón. Para mantener el paso:' : 'Para hoy:', tip: pick(all, seed) }
}
