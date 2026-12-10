import { Link } from 'react-router-dom'
import Kiara from '../Kiara'
import { useDoc, useRows } from '../store'
import { DEFAULT_ARRIVAL, TRIGGERS, type Arrival, type Night, type Settings } from '../types'
import { Area, Card, Chip, Page, Toggle } from '../ui'
import { addDays, lastDays, longDate, shortDate, toggle, today } from '../util'

export default function Noche() {
  const d = today()
  const last = addDays(d, -1)
  const [settings] = useDoc<Settings>('settings', 'main')
  const steps = settings.arrivalSteps?.length ? settings.arrivalSteps : DEFAULT_ARRIVAL
  const [arrival, setArrival] = useDoc<Arrival>('arrival', d)
  const done = arrival.done ?? []
  const [night, setNight] = useDoc<Night>('night', last)
  const triggers = night.triggers ?? []

  const all = useRows<Night>('night')
  const nights = new Map(all.map((n) => [n.id, n.data]))
  const recent = all.filter((n) => n.id > addDays(d, -31))
  const counts = new Map<string, number>()
  for (const n of recent.filter((x) => x.data.rating !== 'bien')) for (const t of n.data.triggers ?? []) counts.set(t, (counts.get(t) ?? 0) + 1)
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
  const good = recent.filter((n) => n.data.rating === 'bien').length
  const strip = lastDays(last, 14)

  return (
    <Page kicker="Tu hora de riesgo empieza al llegar a casa" title="La noche">
      <Card
        title={
          <span className="flex items-center justify-between gap-3">
            <span>Llegué a casa</span>
            <span className="font-sans text-[15px] font-semibold text-mute">
              {done.filter((s) => steps.includes(s)).length}/{steps.length}
            </span>
          </span>
        }
        hint="Tres pasos antes de echarte en el sillón."
      >
        <ul className="space-y-2">
          {steps.map((s) => (
            <li key={s}>
              <button
                type="button"
                aria-pressed={done.includes(s)}
                onClick={() => setArrival({ done: toggle(done, s) })}
                className={`toon-sm press flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left text-[16px] font-medium ${done.includes(s) ? 'bg-grass text-[#13240e]' : 'bg-card'}`}
              >
                <span className={`grid size-7 shrink-0 place-items-center rounded-lg border-[2.5px] border-line ${done.includes(s) ? 'bg-[#fff8e6] text-[#13240e]' : ''}`}>{done.includes(s) ? '✓' : ''}</span>
                {s}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[14px] text-mute">Regla de toda la noche: el cel no entra a la cama. Ni tantito.</p>
      </Card>

      <Card title="Si la noche se empieza a torcer" tone="gum">
        <ol className="list-decimal space-y-2 pl-5 text-[16px]">
          <li>Levántate y cámbiate de cuarto. El lugar alimenta el impulso.</li>
          <li>Ponle nombre: ¿hambre, cansancio, aburrimiento, ansiedad o soledad?</li>
          <li>Si es hambre de verdad, come algo planeado y sentado. Si no, agua.</li>
          <li>El impulso sube y baja. Aguanta diez minutos haciendo otra cosa.</li>
          <li>Si es más que un mal rato, ve a Seguridad.</li>
        </ol>
        <Link to="/seguridad" className="mt-3 inline-flex min-h-11 items-center font-semibold text-alert underline underline-offset-4">
          Abrir mi plan de seguridad
        </Link>
      </Card>

      <Card title="¿Cómo estuvo anoche?" hint={`Noche del ${longDate(last)}. Treinta segundos, sin juicio.`}>
        <div className="grid grid-cols-3 gap-2">
          <Toggle on={night.rating === 'bien'} onClick={() => setNight({ rating: 'bien' })}>
            Chingón
          </Toggle>
          <Toggle on={night.rating === 'regular'} color="sun" onClick={() => setNight({ rating: 'regular' })}>
            Más o menos
          </Toggle>
          <Toggle on={night.rating === 'dificil'} color="alert" onClick={() => setNight({ rating: 'dificil' })}>
            Culero
          </Toggle>
        </div>
        {night.rating && night.rating !== 'bien' && (
          <div className="mt-5 space-y-4">
            <fieldset>
              <legend className="font-semibold">¿Qué la detonó?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {TRIGGERS.map((t) => (
                  <Chip key={t} on={triggers.includes(t)} onClick={() => setNight({ triggers: toggle(triggers, t) })}>
                    {t}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <Area label="Error y causa: ¿qué pasó y por qué?" value={night.what} onChange={(v) => setNight({ what: v })} />
            <Area label="Sistema: ¿qué cambias para la próxima?" value={night.adjust} onChange={(v) => setNight({ adjust: v })} />
          </div>
        )}
        {night.rating === 'bien' && <p className="mt-3 text-[15px] text-mute">Eso. ¿Qué hiciste distinto? Repítelo hoy.</p>}
      </Card>

      <Card title="Lo que dicen tus noches">
        <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1">
          {strip.map((x) => {
            const r = nights.get(x)?.rating
            return (
              <span
                key={x}
                title={`${shortDate(x)}: ${r ?? 'sin registro'}`}
                className={`h-8 rounded-md border-2 border-line ${r === 'bien' ? 'bg-grass' : r === 'regular' ? 'bg-sun' : r === 'dificil' ? 'bg-alert' : 'bg-card'}`}
              />
            )
          })}
        </div>
        <div className="mt-1 flex justify-between text-[13px] text-mute">
          <span>{shortDate(strip[0])}</span>
          <span>{shortDate(last)}</span>
        </div>
        <div className="mt-4 text-[15px]">
          {recent.length >= 5 ? (
            <p>
              De {recent.length} noches registradas en 30 días, {good} fueron chingonas.
              {top.length > 0 && (
                <>
                  {' '}En las demás, lo que más aparece es{' '}
                  {top.map(([t, n], i) => (
                    <span key={t}>
                      {i > 0 && (i === top.length - 1 ? ' y ' : ', ')}
                      <strong>{t}</strong> ({n})
                    </span>
                  ))}
                  .
                </>
              )}
            </p>
          ) : (
            <p className="text-mute">Con cinco noches registradas aquí aparece qué detona las culeras (llevas {recent.length}).</p>
          )}
        </div>
      </Card>

      <div className="flex justify-center pt-2">
        <Kiara mood="dormida" size={90} className="text-ink" />
      </div>
    </Page>
  )
}
