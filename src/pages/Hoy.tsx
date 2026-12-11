import { useNavigate } from 'react-router-dom'
import Kiara from '../Kiara'
import { useDoc, useRows } from '../store'
import { tipFor } from '../tips'
import { EXTRAS, EX_TYPES, NOFAP_TRIGGERS, type Day, type Night, type Settings } from '../types'
import { Card, Chip, Toggle } from '../ui'
import { addDays, lastDays, longDate, toggle, today } from '../util'

function greeting(hour: number, won: boolean) {
  if (won) return 'Eso, cabrón. Así se hace.'
  if (hour < 7) return '¿Despierto tan temprano? Sin cel, eh.'
  if (hour < 12) return 'Buenos días, cabrón. A darle.'
  if (hour < 19) return '¿Qué onda, carnal? Tres cosas y el día es tuyo.'
  if (hour < 23) return 'Ya es de noche: cel fuera del cuarto y a lo tuyo.'
  return 'Ya es tarde, güey. El cel afuera y a dormir.'
}

/** Una fila del marcador: qué se cumple, a la izquierda; sí o no, a la derecha. */
function Row({ label, yes, no, value, onYes, onNo }: { label: string; yes: string; no: string; value?: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <p className="text-[16px] font-semibold leading-tight">{label}</p>
      <div className="grid shrink-0 grid-cols-2 gap-1.5">
        <Toggle on={value === true} onClick={onYes}>
          <span className="block min-w-14">{yes}</span>
        </Toggle>
        <Toggle on={value === false} tone="fail" onClick={onNo}>
          <span className="block min-w-14">{no}</span>
        </Toggle>
      </div>
    </div>
  )
}

function Scoreboard({ day, set }: { day: Partial<Day>; set: (p: Partial<Day>) => void }) {
  const count = [day.nofap === 'limpio', day.phoneOut === true, day.mfp === true].filter(Boolean).length
  const won = count === 3
  return (
    <section id="fundamentales" className="sheet p-5">
      <div className="flex items-end justify-between gap-4 border-b-2 border-line pb-3">
        <h2 className="font-display text-[26px] leading-tight">{won ? 'Día ganado' : 'Para ganar el día'}</h2>
        <p className={`font-display text-[56px] leading-[0.85] tabular-nums ${won ? 'text-done' : ''}`} aria-label={`${count} de 3`}>
          {count}
          <span className="text-[30px] text-mute">/3</span>
        </p>
      </div>
      <div className="divide-y divide-line/25">
        <Row label="No fap" yes="Limpio" no="Caí" value={day.nofap ? day.nofap === 'limpio' : undefined} onYes={() => set({ nofap: 'limpio' })} onNo={() => set({ nofap: 'cai' })} />
        {day.nofap === 'cai' && (
          <div className="space-y-3 pb-4">
            <p className="text-[15px] text-mute">Pasa. Anota el contexto para encontrar el patrón.</p>
            <div className="flex flex-wrap gap-1.5">
              {(['mañana', 'tarde', 'noche'] as const).map((w) => (
                <Chip key={w} on={day.nofapWhen === w} onClick={() => set({ nofapWhen: w })}>
                  {w}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {NOFAP_TRIGGERS.map((t) => (
                <Chip key={t} on={(day.nofapTriggers ?? []).includes(t)} onClick={() => set({ nofapTriggers: toggle(day.nofapTriggers ?? [], t) })}>
                  {t}
                </Chip>
              ))}
            </div>
          </div>
        )}
        <Row label="Anoche el cel durmió fuera del cuarto" yes="Sí" no="No" value={day.phoneOut} onYes={() => set({ phoneOut: true })} onNo={() => set({ phoneOut: false })} />
        <Row label="Comida registrada en MyFitnessPal" yes="Sí" no="No" value={day.mfp} onYes={() => set({ mfp: true })} onNo={() => set({ mfp: false, honesty: undefined })} />
        {day.mfp && (
          <div className="pb-1 pt-1">
            <p className="text-[15px] text-mute">¿Qué tan honesto fuiste al registrar?</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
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
    </section>
  )
}

function Clean30({ days }: { days: Map<string, Partial<Day>> }) {
  const range = lastDays(today(), 30)
  const clean = range.filter((d) => days.get(d)?.nofap === 'limpio').length
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[26px]">Días limpios</h2>
        <p className="font-display text-[40px] leading-none tabular-nums">
          {clean}
          <span className="text-[22px] text-mute"> de 30</span>
        </p>
      </div>
      <div className="mt-3 grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1" aria-hidden="true">
        {range.map((d) => {
          const v = days.get(d)?.nofap
          return <span key={d} className={`h-4 rounded-[2px] border-[1.5px] border-line ${v === 'limpio' ? 'bg-done' : v === 'cai' ? 'bg-fail' : ''}`} />
        })}
      </div>
      <p className="mt-2 text-[14px] text-mute">Últimos 30 días. Un tropiezo no borra lo demás; vacío es sin registrar.</p>
    </Card>
  )
}

function Checkin({ day, set }: { day: Partial<Day>; set: (p: Partial<Day>) => void }) {
  const nav = useNavigate()
  return (
    <Card title="Check-in">
      <div className="space-y-5">
        <fieldset>
          <legend className="text-[16px] font-semibold">Energía y ánimo</legend>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <Toggle key={n} on={day.mood === n} tone="ink" label={`Ánimo ${n} de 5`} onClick={() => set({ mood: n })}>
                {n}
              </Toggle>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[14px] text-mute">
            <span>Bajo</span>
            <span>A tope</span>
          </div>
        </fieldset>
        <label className="flex items-center justify-between gap-3">
          <span className="text-[16px] font-semibold">Horas de sueño</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={16}
            step={0.5}
            value={day.sleepH ?? ''}
            onChange={(e) => set({ sleepH: e.target.value === '' ? undefined : Number(e.target.value) })}
            className="field h-12 w-24 tabular-nums"
          />
        </label>
        <div className="flex items-center justify-between gap-3 border-t-2 border-line/20 pt-4">
          <p className="text-[15px] leading-snug">¿Pensamientos de hacerte daño hoy?</p>
          <div className="grid shrink-0 grid-cols-2 gap-1.5">
            <Toggle on={day.risk === 'no'} tone="ink" onClick={() => set({ risk: 'no' })}>
              <span className="block min-w-10">No</span>
            </Toggle>
            <Toggle
              on={day.risk === 'si'}
              tone="fail"
              onClick={() => {
                set({ risk: 'si' })
                nav('/ayuda/ahora')
              }}
            >
              <span className="block min-w-10">Sí</span>
            </Toggle>
          </div>
        </div>
      </div>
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
          <p className="text-[16px] font-semibold">
            Agua <span className="ml-1 font-display text-[24px] tabular-nums">{water}</span> <span className="text-mute">{water === 1 ? 'vaso' : 'vasos'}</span>
          </p>
          <div className="flex gap-1.5">
            <button aria-label="Un vaso menos" onClick={() => set({ water: Math.max(0, water - 1) })} className="tab size-12 bg-card text-[22px] font-semibold">
              −
            </button>
            <button aria-label="Un vaso más" onClick={() => set({ water: water + 1 })} className="tab size-12 bg-ink text-[22px] font-semibold text-[var(--paper)]">
              +
            </button>
          </div>
        </div>
        <div>
          <p className="text-[16px] font-semibold">Ejercicio</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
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
                className="field h-12 w-24 tabular-nums"
              />
            </label>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {EXTRAS.map((x) => (
            <Toggle key={x.key} on={extras.includes(x.key)} onClick={() => set({ extras: toggle(extras, x.key) })}>
              {x.label}
            </Toggle>
          ))}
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
      <section className="flex items-center justify-between gap-4 pt-1">
        <div>
          <p className="text-[15px] text-mute first-letter:uppercase">{longDate(d)}</p>
          <h1 className="mt-1 font-display text-[34px] leading-[1.05]">{greeting(hour, won)}</h1>
        </div>
        <Kiara mood="tranqui" size={68} className="shrink-0" />
      </section>

      <Scoreboard day={day} set={set} />

      <Card tone="note">
        <p className="text-[15px] font-semibold">{why}</p>
        <p className="mt-2 font-display text-[26px] leading-[1.15]">{tip.text}</p>
        <p className="mt-2 text-[14px] text-mute">{tip.source}</p>
      </Card>

      <Clean30 days={days} />
      <Checkin day={day} set={set} />
      <Extras day={day} set={set} />
    </div>
  )
}
