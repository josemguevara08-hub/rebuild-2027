import { Link } from 'react-router-dom'
import { useState } from 'react'
import { KiaraCuarto } from '../Kiara'
import { today, useData } from '../data'
import { addDays, parse } from '../domain'
import { Ahora, useHora } from '../ahora'
import { Momento, useMomento } from '../habitos/gastos'
import { Marcador } from '../camino'
import { useCompromisos } from '../plan'
import { usePrefs } from '../App'
import { Brand, st } from '../ui'

// Días desde la última vez que se abrió la app (se lee antes de actualizarla).
let lastOpen: string | null = null
try {
  lastOpen = localStorage.getItem('rebuild.lastOpen')
  localStorage.setItem('rebuild.lastOpen', today())
} catch {
  /* sin almacenamiento */
}
const daysAway = lastOpen ? Math.round((parse(today()).getTime() - parse(lastOpen).getTime()) / 86400000) : 0

const longDate = (s: string) => parse(s).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })
const weekday = (s: string) => {
  const w = parse(s).toLocaleDateString('es-MX', { weekday: 'long' })
  return w[0].toUpperCase() + w.slice(1)
}

export default function Inicio({ onKiara, mode }: { onKiara: () => void; mode: string }) {
  const d = useData()
  const [prefs] = usePrefs()
  const t = today()
  const [away] = useState(daysAway)
  const cumple = useCompromisos()
  const now = useHora()
  const momento = useMomento(d, t, now) // entre 7 y 8 p. m. todavía puede tocar

  const btn = 'flex min-h-14 w-full items-center justify-center rounded-[18px] px-4 text-[18px] font-medium'
  const strong = `${btn} bg-accent text-[var(--on-accent)]`
  const ghost = `${btn} sheet`

  if (away >= 3)
    return (
      <div className="px-5 pb-36">
        <Brand />
        <p className="st mt-4 text-[15px] text-mute">{weekday(t)} {longDate(t)}</p>
        <h1 {...st(1)} className="st font-display text-[34px] leading-[1.08] ">
          Aquí seguimos, {prefs.name}
        </h1>
        <p {...st(2)} className="st mt-2 text-ink2">
          Pasaron {away} días. ¿Qué cabe hoy?
        </p>
        <div {...st(3)} className="st my-5">
          <KiaraCuarto onClaude={onKiara} className="h-[270px] rounded-[28px]" />
        </div>
        <div className="space-y-2">
          <Link {...st(4)} to="/dia" className={`st ${strong}`}>
            Solo mi plan de hoy
          </Link>
          <Link {...st(5)} to="/dia/mes" className={`st ${ghost}`}>
            Completar lo que recuerde
          </Link>
          <Link {...st(6)} to="/dia" className="st flex min-h-11 items-center justify-center text-ink2 underline underline-offset-4">
            Empezar limpio hoy
          </Link>
        </div>
      </div>
    )

  if (mode === 'noche')
    return (
      <div className="px-5 pb-36">
        <Brand />
        <p className="st mt-4 text-[15px] text-mute">
          {weekday(t)} {longDate(t)}, noche
        </p>
        <h1 {...st(1)} className="st font-display text-[34px] leading-[1.08] ">
          Ya llegaste
        </h1>
        <p {...st(2)} className="st mt-2 text-ink2">
          Aquí no hay pendientes. Cena, respira, y la noche la arrancas tú cuando quieras
        </p>
        <div {...st(3)} className="st mt-5 mb-3">
          <KiaraCuarto onClaude={onKiara} className="h-[270px] rounded-[28px]" />
        </div>
        <p {...st(4)} className="st mb-6 text-center text-[15px] text-mute">
          El cel duerme fuera de la cama
        </p>
        {momento && (
          <div className="mb-4">
            <Momento {...momento} d={d} date={t} now={now} />
          </div>
        )}
        <Link {...st(5)} to="/noche" className={`st ${strong}`}>
          Empezar mi noche
        </Link>
        <Link {...st(6)} to="/dia" className="st mt-1 flex min-h-11 items-center justify-center text-ink2 underline underline-offset-4">
          Preparar mañana
        </Link>
      </div>
    )

  return (
    <div className="pb-36">
      <div className="flex items-center justify-between gap-3 px-5">
        <Brand />
        <Marcador d={d} />
      </div>
      <KiaraCuarto onClaude={onKiara} className="h-[clamp(168px,24dvh,270px)] lg:rounded-[28px]" />
      <div className="relative -mt-4 rounded-t-[28px] bg-paper px-5 pt-4">
        <h1 className="mb-2 font-display text-[24px] leading-none">
          {weekday(t)} {longDate(t)}
        </h1>
        <Ahora d={d} date={t} />
        {cumple > 0 && (
          <Link to="/habitos/camila" className="sheet mt-7 flex min-h-14 items-center justify-between px-4 font-medium">
            Quedaste de algo para hoy <span aria-hidden="true">›</span>
          </Link>
        )}
        <Link to="/dia" className="mt-7 flex min-h-14 items-center justify-center rounded-[18px] bg-accent text-[18px] text-[var(--on-accent)]">
          Ver el camino de hoy
        </Link>
      </div>
    </div>
  )
}
