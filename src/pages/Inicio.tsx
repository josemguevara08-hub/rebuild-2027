import { Link } from 'react-router-dom'
import { useState } from 'react'
import { Kiara } from '../Kiara'
import { today, useData } from '../data'
import { addDays, parse } from '../domain'
import { entriesFor, Row } from '../timeline'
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
  const now = new Date()
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const all = entriesFor(d, t, true)

  const btn = 'flex min-h-12 w-full items-center justify-center rounded-xl px-4 font-medium transition-transform active:scale-[.98]'
  const strong = `${btn} bg-accent text-[var(--on-accent)]`
  const ghost = `${btn} border border-line bg-card`

  if (away >= 3)
    return (
      <div className="px-5 pb-36">
        <Brand />
        <p className="st mt-4 text-[15px] text-mute">{weekday(t)} {longDate(t)}</p>
        <h1 {...st(1)} className="st font-display text-[34px] leading-[1.08] tracking-[-0.02em]">
          Aquí seguimos, {prefs.name}
        </h1>
        <p {...st(2)} className="st mt-2 text-ink2">
          Pasaron {away} días. ¿Qué cabe hoy?
        </p>
        <div {...st(3)} className="st my-7 flex justify-center">
          <Kiara h={190} onClick={onKiara} pill="below" />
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
        <h1 {...st(1)} className="st font-display text-[34px] leading-[1.08] tracking-[-0.02em]">
          Ya llegaste
        </h1>
        <p {...st(2)} className="st mt-2 text-ink2">
          Aquí no hay pendientes. Cena, respira, y la noche la arrancas tú cuando quieras
        </p>
        <div {...st(3)} className="st mt-8 mb-3 flex justify-center">
          <Kiara h={170} onClick={onKiara} pill="below" />
        </div>
        <p {...st(4)} className="st mb-6 text-center text-[15px] text-mute">
          El cel duerme fuera de la cama
        </p>
        <Link {...st(5)} to="/noche" className={`st ${strong}`}>
          Empezar mi noche
        </Link>
        <Link {...st(6)} to="/dia" className="st mt-1 flex min-h-11 items-center justify-center text-ink2 underline underline-offset-4">
          Preparar mañana
        </Link>
      </div>
    )

  const next = all.find((e) => e.time >= hhmm) ?? all[all.length - 1]
  const morning = all.filter((e) => e.time < (hhmm < '12:00' ? '13:00' : '23:59') && e.time >= (hhmm < '12:00' ? '00:00' : hhmm)).slice(0, 5)
  const nextName = next ? (next.kind === 'habit' ? d.habits[next.habit].name : next.kind === 'item' ? next.title : 'Llegué a casa') : ''
  const greet = now.getHours() < 12 ? 'Buenos días' : 'Buenas tardes'

  return (
    <div className="px-5 pb-36">
      <Brand />
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
        <div>
          <p className="st text-[15px] text-mute">{weekday(t)}</p>
          <h1 {...st(1)} className="st font-display text-[34px] leading-[1.08] tracking-[-0.02em]">
            {longDate(t)}
          </h1>
          <p {...st(2)} className="st mt-2 text-ink2">
            {greet}, {prefs.name}. Hoy toca la pausa antes de responder
          </p>
        </div>
        <div {...st(2)} className="st -mb-1">
          <Kiara h={138} onClick={onKiara} />
        </div>
      </div>
      {next && (
        <section {...st(3)} className="st sheet mt-3 p-4">
          <p className="text-[14px] text-mute">Lo que sigue, {next.time}</p>
          <h2 className="mt-1 mb-3 font-display text-[21px]">{nextName}</h2>
          <Link to="/dia" className={strong}>
            {now.getHours() < 12 ? 'Seguir con mi mañana' : 'Seguir con mi tarde'}
          </Link>
        </section>
      )}
      {morning.length > 0 && (
        <section {...st(4)} className="st sheet thread mt-3 px-2 py-1">
          {morning.map((e, i) => (
            <Row key={i} e={e} d={d} date={t} today={t} />
          ))}
        </section>
      )}
    </div>
  )
}
