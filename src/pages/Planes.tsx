// Tus 14 planes en el orden del día. Leerlos es la mitad del trabajo: el cerebro ya sabe qué sigue.
import { Link } from 'react-router-dom'
import { savePlan, today, useData, usePlanes } from '../data'
import { METODO } from '../metodo'
import { scheduleOn } from '../metrics'
import { cueDe, minus } from '../ahora'
import { UnAjuste } from '../plan'
import { color } from '../habitos/comun'
import { Objeto } from '../habitos/objetos'
import { Brand, st } from '../ui'

export default function Planes() {
  const d = useData()
  const planes = usePlanes()
  const t = today()
  const list = Object.keys(METODO)
    .filter((id) => d.habits[id].status === 'activa')
    .map((id) => ({ id, time: scheduleOn(d.schedules, id, t)?.time ?? (id === 'agua' ? '08:00' : '99') }))
    .sort((a, b) => a.time.localeCompare(b.time))
  const faltan = list.filter(({ id }) => !planes[id]?.ok).length
  return (
    <div className="space-y-3 px-5 pb-36">
      <Brand />
      <h1 {...st(0)} className="st font-display text-[34px] leading-none">
        Mis planes
      </h1>
      <p className="text-ink2">Decidir de antes cuándo y qué primero es de lo que mejor funciona. Léelos y haz tuyos los que te hagan sentido</p>
      <UnAjuste d={d} />
      {faltan > 1 && (
        <button className="min-h-14 w-full rounded-[18px] bg-accent text-[18px] text-[var(--on-accent)]" onClick={() => list.forEach(({ id }) => !planes[id]?.ok && scheduleOn(d.schedules, id, t)?.time && savePlan(id, { ok: true }))}>
          Quedarme con los que ya tienen hora
        </button>
      )}
      <ul className="space-y-2.5">
        {list.map(({ id, time }, i) => {
          const p = planes[id] ?? {}
          const cue = cueDe(d, id, p)
          return (
            <li key={id} {...st(Math.min(i, 8))}>
              <Link to={`/habitos/${id}`} className="hab sheet flex items-center gap-3 p-3" style={color(d.habits[id].color)}>
                <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[var(--h-tint)]">
                  <Objeto id={id} nivel={1} className="w-10" />
                </span>
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block text-[14px] font-medium text-[var(--h-ink)]">
                    {d.habits[id].name}
                    {time < '99' && id !== 'agua' && `, ${time}`}
                    {!p.ok && <span className="text-mute">, sugerido</span>}
                  </span>
                  {cue ? (
                    <>
                      <b className="font-extrabold">{cue}:</b> {minus(p.paso || METODO[id].paso)}
                    </>
                  ) : (
                    'Todavía no tiene momento'
                  )}
                </span>
                <span className="text-mute">›</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
