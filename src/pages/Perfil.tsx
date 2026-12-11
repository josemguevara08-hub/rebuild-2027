import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../data'
import { useRows } from '../store'
import { usePrefs } from '../App'
import { Brand, Dot, st } from '../ui'

type Goal = { title?: string; area?: string; target?: string; done?: boolean }

function Inline({ label, value, onSave, display = false }: { label: string; value: string; onSave: (v: string) => void; display?: boolean }) {
  const [v, setV] = useState(value)
  return (
    <label className="block">
      <span className="text-[14px] text-mute">{label}</span>
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => v.trim() && v !== value && onSave(v.trim())}
        className={`mt-1 w-full border-b border-line bg-transparent pb-1 outline-none focus:border-accent ${display ? 'font-display text-[26px]' : 'font-display text-[19px]'}`}
      />
    </label>
  )
}

export default function Perfil() {
  const d = useData()
  const [prefs, setPrefs] = usePrefs()
  const goals = useRows<Goal>('goal').filter((g) => !g.deleted && g.data.title)
  const plan = Object.entries(d.habits)
    .filter(([, h]) => h.plan)
    .sort(([, a], [, b]) => a.order - b.order)

  return (
    <div className="space-y-3 px-5 pb-36">
      <Brand />
      <h1 {...st(0)} className="st font-display text-[32px] leading-tight tracking-[-0.02em]">
        Perfil
      </h1>
      <section {...st(1)} className="st sheet space-y-4 p-4">
        <Inline label="Cómo te digo" value={prefs.name} onSave={(name) => setPrefs({ name })} display />
        <Inline label="Lo que elegí cuidar" value={prefs.care} onSave={(care) => setPrefs({ care })} />
      </section>

      <p className="pt-2 text-[14px] font-medium text-mute">Por qué hago mi plan</p>
      <section {...st(2)} className="st sheet px-4">
        {plan.map(([id, h]) => (
          <Link key={id} to={`/habitos/${id}`} className="grid min-h-[60px] grid-cols-[12px_minmax(0,1fr)_auto] items-center gap-3 border-b border-line py-3 last:border-0">
            <Dot color={h.color} />
            <span>
              <span className="block font-medium">{h.name}</span>
              <span className="block font-display text-[16px] text-ink2">{h.why || 'Escribe por qué te importa'}</span>
            </span>
            <span className="text-mute">›</span>
          </Link>
        ))}
      </section>

      {goals.length > 0 && (
        <>
          <p className="pt-2 text-[14px] font-medium text-mute">Plan 2027</p>
          <section {...st(3)} className="st sheet px-4">
            {goals.map((g) => (
              <div key={g.id} className="border-b border-line py-3 last:border-0">
                <p className={g.data.done ? 'text-mute line-through' : ''}>{g.data.title}</p>
                {(g.data.area || g.data.target) && <p className="text-[14px] text-mute">{[g.data.area, g.data.target].filter(Boolean).join(', ')}</p>}
              </div>
            ))}
          </section>
        </>
      )}

      <section {...st(4)} className="st flex flex-wrap gap-2 pt-2">
        <Link to="/habitos" className="tab inline-flex min-h-11 items-center bg-card px-4 text-[15px]">
          Todos mis hábitos
        </Link>
        <Link to="/ajustes" className="tab inline-flex min-h-11 items-center bg-card px-4 text-[15px]">
          Lo que Claude puede ver
        </Link>
      </section>
    </div>
  )
}
