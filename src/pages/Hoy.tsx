import { Link, useNavigate } from 'react-router-dom'
import Kiara from '../Kiara'
import { useDoc, useRows } from '../store'
import { tipFor } from '../tips'
import { EXTRAS, EX_TYPES, NOFAP_TRIGGERS, type Day, type Night, type Settings } from '../types'
import { Card, Chip, Toggle } from '../ui'
import { addDays, isNight, lastDays, longDate, toggle, today } from '../util'

function greeting(hour: number, won: boolean) {
  if (won) return '¡Eso, chingón! Día ganado. Lo demás ya es pura ganancia.'
  if (hour < 7) return '¿Qué haces despierto, güey? Si ya no duermes, al menos sin cel.'
  if (hour < 12) return '¡Buenos días, cabrón! A levantarse, que el día no se va a hacer solo.'
  if (hour < 19) return '¿Qué onda, carnal? Tres cosas y el día es tuyo.'
  if (hour < 23) return 'Ya es de noche. Aquí es donde se pone cabrón: cel fuera del cuarto y a lo tuyo.'
  return 'Ya es tarde, wey. El cel a cargar afuera y tú a dormir.'
}

function Fundamentals({ d, day, set }: { d: string; day: Partial<Day>; set: (p: Partial<Day>) => void }) {
  const won = day.nofap === 'limpio' && day.phoneOut === true && day.mfp === true
  const count = [day.nofap === 'limpio', day.phoneOut === true, day.mfp === true].filter(Boolean).length
  return (
    <Card
      id="fundamentales"
      title={
        <span className="flex items-center justify-between gap-3">
          <span>Para ganar el día</span>
          <span className={`toon-sm rounded-full px-3 py-0.5 font-display text-[18px] ${won ? 'bg-grass text-[#13240e]' : 'bg-sun text-[#2d1f47]'}`}>{count}/3</span>
        </span>
      }
    >
      <div className="space-y-5">
        <div>
          <p className="font-semibold">No fap hoy</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Toggle on={day.nofap === 'limpio'} onClick={() => set({ nofap: 'limpio' })}>
              Limpio
            </Toggle>
            <Toggle on={day.nofap === 'cai'} color="alert" onClick={() => set({ nofap: 'cai' })}>
              Caí
            </Toggle>
          </div>
          {day.nofap === 'cai' && (
            <div className="mt-3 space-y-3 rounded-2xl bg-soft p-3">
              <p className="text-[15px]">Va, caíste. No es el fin del mundo, pero sí es información. ¿Qué pasó antes?</p>
              <div className="flex flex-wrap gap-2">
                {(['mañana', 'tarde', 'noche'] as const).map((w) => (
                  <Chip key={w} on={day.nofapWhen === w} onClick={() => set({ nofapWhen: w })}>
                    {w}
                  </Chip>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {NOFAP_TRIGGERS.map((t) => (
                  <Chip key={t} on={(day.nofapTriggers ?? []).includes(t)} onClick={() => set({ nofapTriggers: toggle(day.nofapTriggers ?? [], t) })}>
                    {t}
                  </Chip>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <p className="font-semibold">Anoche el cel durmió fuera del cuarto</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Toggle on={day.phoneOut === true} onClick={() => set({ phoneOut: true })}>
              Sí
            </Toggle>
            <Toggle on={day.phoneOut === false} color="alert" onClick={() => set({ phoneOut: false })}>
              No
            </Toggle>
          </div>
        </div>

        <div>
          <p className="font-semibold">Registré mi comida en MyFitnessPal</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Toggle on={day.mfp === true} onClick={() => set({ mfp: true })}>
              Sí
            </Toggle>
            <Toggle on={day.mfp === false} color="alert" onClick={() => set({ mfp: false, honesty: undefined })}>
              No
            </Toggle>
          </div>
          {day.mfp && (
            <div className="mt-3">
              <p className="text-[15px] text-mute">¿Qué tan honesto fuiste? Neta.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Chip on={day.honesty === 'total'} onClick={() => set({ honesty: 'total' })}>
                  Totalmente
                </Chip>
                <Chip on={day.honesty === 'masomenos'} onClick={() => set({ honesty: 'masomenos' })}>
                  Más o menos
                </Chip>
                <Chip on={day.honesty === 'salte'} onClick={() => set({ honesty: 'salte' })}>
                  Me salté cosas
                </Chip>
              </div>
            </div>
          )}
        </div>
      </div>
      <p className="mt-4 text-[14px] text-mute">{d === today() ? 'Con estas tres el día cuenta. Lo de abajo suma, no resta.' : ''}</p>
    </Card>
  )
}

function Clean30({ days }: { days: Map<string, Partial<Day>> }) {
  const range = lastDays(today(), 30)
  const clean = range.filter((d) => days.get(d)?.nofap === 'limpio').length
  const logged = range.filter((d) => days.get(d)?.nofap).length
  return (
    <Card title="Días limpios" hint="Últimos 30 días. Un tropiezo no borra nada.">
      <p className="font-display text-[44px] leading-none">
        {clean}
        <span className="ml-1 font-sans text-[18px] font-semibold text-mute">de 30</span>
      </p>
      <div className="mt-3 grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1" aria-hidden="true">
        {range.map((d) => {
          const v = days.get(d)?.nofap
          return <span key={d} className={`h-4 rounded-[5px] border-2 border-line ${v === 'limpio' ? 'bg-grass' : v === 'cai' ? 'bg-alert' : 'bg-card'}`} />
        })}
      </div>
      {logged < 30 && <p className="mt-2 text-[13px] text-mute">Los cuadros vacíos son días sin registrar.</p>}
    </Card>
  )
}

function Extras({ day, set }: { day: Partial<Day>; set: (p: Partial<Day>) => void }) {
  const water = day.water ?? 0
  const extras = day.extras ?? []
  return (
    <Card title="Extras" hint="Suman, no restan.">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Agua</p>
            <p className="text-[14px] text-mute">{water} {water === 1 ? 'vaso' : 'vasos'}</p>
          </div>
          <div className="flex items-center gap-2">
            <button aria-label="Un vaso menos" onClick={() => set({ water: Math.max(0, water - 1) })} className="toon-sm press size-12 bg-card font-display text-[24px]">
              −
            </button>
            <button aria-label="Un vaso más" onClick={() => set({ water: water + 1 })} className="toon-sm press size-12 bg-pop font-display text-[24px] text-[var(--on-pop)]">
              +
            </button>
          </div>
        </div>

        <div>
          <p className="font-semibold">Ejercicio</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EX_TYPES.map((t) => (
              <Chip key={t} on={day.exType === t} onClick={() => set({ exType: day.exType === t ? undefined : t })}>
                {t}
              </Chip>
            ))}
          </div>
          {day.exType && (
            <label className="mt-3 flex items-center gap-3">
              <span className="text-[15px]">Minutos</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={600}
                value={day.exMin ?? ''}
                onChange={(e) => set({ exMin: e.target.value === '' ? undefined : Number(e.target.value) })}
                className="field h-12 w-28 tabular-nums"
              />
            </label>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {EXTRAS.map((x) => (
            <Toggle key={x.key} on={extras.includes(x.key)} color="sun" onClick={() => set({ extras: toggle(extras, x.key) })}>
              {x.label}
            </Toggle>
          ))}
        </div>
      </div>
    </Card>
  )
}

function Checkin({ day, set }: { day: Partial<Day>; set: (p: Partial<Day>) => void }) {
  const nav = useNavigate()
  return (
    <Card title="¿Cómo amaneciste?">
      <div className="space-y-5">
        <fieldset>
          <legend className="font-semibold">Ánimo</legend>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <Toggle key={n} on={day.mood === n} color="sun" label={`Ánimo ${n} de 5`} onClick={() => set({ mood: n })}>
                {n}
              </Toggle>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[13px] text-mute">
            <span>De la verga</span>
            <span>Chingón</span>
          </div>
        </fieldset>
        <label className="flex items-center justify-between gap-3">
          <span className="font-semibold">Horas que dormí</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={16}
            step={0.5}
            value={day.sleepH ?? ''}
            onChange={(e) => set({ sleepH: e.target.value === '' ? undefined : Number(e.target.value) })}
            className="field h-12 w-28 tabular-nums"
          />
        </label>
        <div className="border-t-[2.5px] border-dashed border-line/30 pt-4">
          <p className="text-[15px]">¿Hoy has tenido pensamientos de hacerte daño o de quitarte la vida?</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Toggle on={day.risk === 'no'} onClick={() => set({ risk: 'no' })}>
              No
            </Toggle>
            <Toggle
              on={day.risk === 'si'}
              color="alert"
              onClick={() => {
                set({ risk: 'si' })
                nav('/seguridad/ahora')
              }}
            >
              Sí
            </Toggle>
          </div>
        </div>
      </div>
    </Card>
  )
}

export default function Hoy() {
  const d = today()
  const hour = new Date().getHours()
  const [day, set] = useDoc<Day>('day', d)
  const [yesterday] = useDoc<Day>('day', addDays(d, -1))
  const [lastNight] = useDoc<Night>('night', addDays(d, -1))
  const [settings] = useDoc<Settings>('settings', 'main')
  const all = useRows<Day>('day')
  const days = new Map(all.map((r) => [r.id, r.data]))
  const won = day.nofap === 'limpio' && day.phoneOut === true && day.mfp === true

  let daysNoExercise = 0
  for (let i = 1; i <= 7; i++) {
    const x = days.get(addDays(d, -i))
    if (!x || x.exType) break
    daysNoExercise++
  }
  const clean30 = lastDays(d, 30).filter((x) => days.get(x)?.nofap === 'limpio').length
  const { why, tip } = tipFor({ date: d, hour, lastNight, yesterday, clean30, daysNoExercise, therapyTips: settings.therapyTips ?? [] })

  return (
    <div className="space-y-5">
      <section className="flex items-end gap-3 pt-1">
        <Kiara mood={won ? 'feliz' : isNight() ? 'tranqui' : 'feliz'} size={112} className="bob shrink-0 text-ink" />
        <div className="toon relative mb-6 flex-1 px-4 py-3">
          <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-mute">{longDate(d)}</p>
          <p className="mt-1 text-[17px] leading-snug font-medium">{greeting(hour, won)}</p>
          <span aria-hidden="true" className="absolute -left-[11px] bottom-5 size-5 rotate-45 border-b-[3px] border-l-[3px] border-line bg-card" />
        </div>
      </section>

      <Fundamentals d={d} day={day} set={set} />

      <Card tone="sun">
        <p className="text-[15px] font-semibold">{why}</p>
        <p className="mt-2 font-display text-[22px] leading-tight tracking-wide">{tip.text}</p>
        <p className="mt-2 text-[13px] text-mute">— {tip.source}</p>
      </Card>

      <Clean30 days={days} />
      <Checkin day={day} set={set} />
      <Extras day={day} set={set} />

      <Link to="/bajon" className="toon press flex min-h-16 items-center justify-between gap-3 bg-gum px-5 text-[#2d1f47]">
        <span className="font-display text-[22px] tracking-wide">Me siento bajoneado</span>
        <span className="text-[15px] font-semibold">Modo bajón →</span>
      </Link>
    </div>
  )
}
