import { Ahora } from '../ahora'
import { useData } from '../data'
import { Preparar } from '../plan'
import { useDoc, useRows } from '../store'
import { DEFAULT_ARRIVAL, TRIGGERS, type Arrival, type Night, type Settings } from '../types'
import { Area, Card, Chip, Page, Toggle } from '../ui'
import { addDays, lastDays, longDate, shortDate, toggle, today } from '../util'

export default function Noche() {
  const d = today()
  const data = useData()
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
    <Page title="La noche" intro="Una cosa a la vez, y a dormir">
      <Ahora d={data} date={d} />
      <div className="h-2" />
      <Preparar d={data} />
      <Card
        title={
          <span className="flex items-center justify-between gap-3">
            <span>Llegué a casa</span>
            <span className="text-[30px] tabular-nums text-mute">
              {done.filter((s) => steps.includes(s)).length}/{steps.length}
            </span>
          </span>
        }
      >
        <ul className="divide-y divide-line/25">
          {steps.map((s) => (
            <li key={s}>
              <button
                type="button"
                aria-pressed={done.includes(s)}
                onClick={() => setArrival({ done: toggle(done, s) })}
                className="flex min-h-13 w-full items-center gap-3 py-2.5 text-left text-[17px]"
              >
                <span className={`grid size-7 shrink-0 place-items-center rounded-[4px] border-2 border-line text-[16px] font-bold ${done.includes(s) ? 'bg-done text-[var(--on-strong)] border-done' : ''}`}>
                  {done.includes(s) ? '✓' : ''}
                </span>
                <span className={done.includes(s) ? 'text-mute line-through decoration-2' : ''}>{s}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[15px] text-mute">Regla de toda la noche: el cel no entra a la cama.</p>
      </Card>

      <Card title="Si se empieza a torcer" tone="note">
        <ol className="list-decimal space-y-2 pl-5 marker:font-semibold">
          <li>Levántate y cámbiate de cuarto. El lugar alimenta el impulso.</li>
          <li>Ponle nombre: ¿hambre, cansancio, aburrimiento, ansiedad o soledad?</li>
          <li>Si es hambre de verdad, come algo planeado y sentado. Si no, agua.</li>
          <li>El impulso sube y baja. Aguanta diez minutos haciendo otra cosa.</li>
        </ol>
      </Card>

      <Card title="¿Cómo estuvo anoche?" hint={`Noche del ${longDate(last)}.`}>
        <div className="grid grid-cols-3 gap-1.5">
          <Toggle on={night.rating === 'bien'} onClick={() => setNight({ rating: 'bien' })}>
            Chingón
          </Toggle>
          <Toggle on={night.rating === 'regular'} tone="ink" onClick={() => setNight({ rating: 'regular' })}>
            Regular
          </Toggle>
          <Toggle on={night.rating === 'dificil'} tone="fail" onClick={() => setNight({ rating: 'dificil' })}>
            Culero
          </Toggle>
        </div>
        {night.rating && night.rating !== 'bien' && (
          <div className="mt-5 space-y-4">
            <fieldset>
              <legend className="text-[16px] font-semibold">¿Qué la detonó?</legend>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TRIGGERS.map((t) => (
                  <Chip key={t} on={triggers.includes(t)} onClick={() => setNight({ triggers: toggle(triggers, t) })}>
                    {t}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <Area label="Qué pasó y por qué" value={night.what} onChange={(v) => setNight({ what: v })} />
            <Area label="Qué cambio para la próxima" value={night.adjust} onChange={(v) => setNight({ adjust: v })} />
          </div>
        )}
        {night.rating === 'bien' && <p className="mt-3 text-[15px] text-mute">¿Qué hiciste distinto? Repítelo hoy.</p>}
      </Card>

      <Card title="Tus últimas 14 noches">
        <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1">
          {strip.map((x) => {
            const r = nights.get(x)?.rating
            return (
              <span
                key={x}
                title={`${shortDate(x)}: ${r ?? 'sin registro'}`}
                className={`h-8 rounded-[3px] border-[1.5px] border-line ${r === 'bien' ? 'bg-done' : r === 'regular' ? 'bg-mute' : r === 'dificil' ? 'bg-fail' : ''}`}
              />
            )
          })}
        </div>
        <div className="mt-1 flex justify-between text-[14px] text-mute">
          <span>{shortDate(strip[0])}</span>
          <span>{shortDate(last)}</span>
        </div>
        <div className="mt-4">
          {recent.length >= 5 ? (
            <p>
              De {recent.length} noches registradas en 30 días, {good} fueron buenas.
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
            <p className="text-mute">Con cinco noches registradas aquí aparece qué detona las malas. Llevas {recent.length}.</p>
          )}
        </div>
      </Card>
    </Page>
  )
}
