import { HashRouter, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import Inicio from './pages/Inicio'
import MiDia from './pages/MiDia'
import Calendario from './pages/Calendario'
import Habitos, { HabitoDetalle } from './pages/Habitos'
import Semana from './pages/Semana'
import { Corriendo } from './tablero'
import Aventura, { Hallazgo } from './pages/Aventura'
import Anio from './pages/Anio'
import Planes from './pages/Planes'
import { Refresca } from './refresca'
import Analiticos from './pages/Analiticos'
import Ayuda, { Ahora } from './pages/Seguridad'
import Perfil from './pages/Perfil'
import Ajustes from './pages/Ajustes'
import Noche from './pages/Noche'
import { Kiara, kiara, useKiaraIdle } from './Kiara'
import { bootstrap, today, useData } from './data'
import { addDays, range } from './domain'
import { windowOf } from './metrics'
import { useDoc } from './store'
import { dismiss, useToast } from './toast'
import { NavIcon } from './ui'

const NAV = [
  { to: '/dia', label: 'Mi día', icon: 'dia' },
  { to: '/habitos', label: 'Hábitos', icon: 'habitos' },
  { to: '/analiticos', label: 'Analíticos', icon: 'analiticos' },
  { to: '/ayuda', label: 'Ayuda', icon: 'ayuda' },
  { to: '/perfil', label: 'Perfil', icon: 'perfil' },
  { to: '/ajustes', label: 'Ajustes', icon: 'ajustes' },
]
const section = (p: string) => (p === '/aventura' || p === '/anio' || p === '/planes' ? 1 : NAV.findIndex((n) => p.startsWith(n.to)))

export type Prefs = { name: string; care: string; bottle: number; motion: boolean; sonido: boolean; claude: Record<string, boolean> }
export const DEFAULT_PREFS: Prefs = {
  name: 'José',
  care: 'Estar presente con los míos',
  bottle: 700,
  motion: true,
  sonido: true,
  claude: { ejercicio: true, meditar: true, agua: true, comer: true },
}
export const usePrefs = () => {
  const [p, set] = useDoc<Prefs>('settings', 'prefs')
  return [{ ...DEFAULT_PREFS, ...p }, set] as const
}

/** Kraft de día, grafito de 7 p. m. a 5 a. m. Se puede forzar con ?modo=dia|noche para pruebas. */
function useMode() {
  const calc = () => {
    const f = new URLSearchParams(location.search).get('modo')
    if (f === 'dia' || f === 'noche') return f
    const h = new Date().getHours()
    return h >= 19 || h < 5 ? 'noche' : 'dia'
  }
  const [mode, setMode] = useState(calc)
  useEffect(() => {
    const t = setInterval(() => setMode(calc()), 60_000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.mode = mode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'noche' ? '#131a2e' : '#ffffff')
    kiara.setNight(mode === 'noche')
  }, [mode])
  return mode
}

function ClaudeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const d = useData()
  const [prefs] = usePrefs()
  const t = today()
  const week = range(addDays(t, -7), addDays(t, -1))
  const allowed = Object.entries(prefs.claude).filter(([, v]) => v).map(([k]) => k).filter((k) => d.habits[k])
  return (
    <>
      <div className={`fixed inset-0 z-40 transition-colors duration-300 ${open ? 'bg-black/30' : 'pointer-events-none bg-transparent'}`} onClick={onClose} />
      <div
        role="dialog"
        aria-label="Claude"
        aria-hidden={!open}
        className={`fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[82dvh] max-w-xl overflow-auto rounded-t-3xl border-t border-line bg-card px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] transition-transform duration-[420ms] ease-[var(--ease)] ${open ? '' : 'translate-y-[105%]'}`}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded bg-line" />
        <h2 className="font-display text-[24px]">Pregúntale a Claude</h2>
        <p className="mt-1 text-ink2">Kiara te lleva con Claude. Solo ve conteos y fechas de lo que autorizaste.</p>
        <div className="mt-4 rounded-2xl bg-soft p-4 text-[15px]">
          <p className="text-mute">Lo que Claude vería de tus últimos 7 días</p>
          <ul className="mt-2 space-y-1">
            {allowed.map((h) => {
              const w = windowOf(d, h, week, t)
              return (
                <li key={h} className="flex justify-between gap-3">
                  <span>{d.habits[h].name}</span>
                  <span className="text-ink2">
                    {w.cumplidas} cumplidas, {w.parciales} parciales, {w.sin_registro} sin registro
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
        <p className="mt-3 text-[15px] text-mute">No ve Diario, Terapia, Camila, Mi decisión, tu carta ni tu plan de seguridad. Lo cambias en Ajustes.</p>
        <button disabled className="mt-4 min-h-12 w-full rounded-xl border-2 border-line text-ink2">
          La conversación con Claude llega en la etapa 3
        </button>
        <button onClick={onClose} className="mt-2 min-h-11 w-full text-ink2 underline underline-offset-4">
          Cerrar
        </button>
      </div>
    </>
  )
}

function Shell() {
  const mode = useMode()
  const loc = useLocation()
  const nav = useNavigate()
  const [prefs] = usePrefs()
  const [claude, setClaude] = useState(false)
  const [, tick] = useState(0)
  const t = useToast()
  const prev = useRef(loc.pathname)
  useKiaraIdle(prefs.motion)
  useEffect(() => {
    document.documentElement.toggleAttribute('data-still', !prefs.motion)
  }, [prefs.motion])

  // Dirección de entrada: según la posición de la pestaña
  const dir = useMemo(() => {
    const a = section(prev.current)
    const b = section(loc.pathname)
    return b === a ? (loc.pathname.length >= prev.current.length ? 1 : -1) : b > a ? 1 : -1
  }, [loc.pathname])
  useEffect(() => {
    if (prev.current !== loc.pathname) {
      if (section(loc.pathname) !== section(prev.current) && loc.pathname !== '/') kiara.face()
      prev.current = loc.pathname
      window.scrollTo(0, 0)
      setClaude(false)
      dismiss()
    }
  }, [loc.pathname, dir])

  const cur = section(loc.pathname)
  const enHabito = /^\/(habitos|anio|aventura|planes|noche|dia($|\/semana))/.test(loc.pathname) // ahí va junto al título: abajo taparía botones
  // En laptop, el tablero, la semana y los hábitos usan todo el ancho
  const ancho = /^\/(dia($|\/semana)|habitos)/.test(loc.pathname)
  const showKiara = !enHabito && loc.pathname !== '/' && !loc.pathname.startsWith('/ayuda')
  // Mientras desplazas, Kiara se aparta para no tapar lo que estás leyendo
  const [scrolling, setScrolling] = useState(false)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const on = () => {
      setScrolling(true)
      clearTimeout(t)
      t = setTimeout(() => setScrolling(false), 650)
    }
    addEventListener('scroll', on, { passive: true })
    return () => {
      removeEventListener('scroll', on)
      clearTimeout(t)
    }
  }, [])
  const openClaude = () => {
    kiara.face()
    setClaude(true)
  }

  return (
    <div className={`mx-auto min-h-dvh max-w-xl pt-[env(safe-area-inset-top)] ${ancho ? 'lg:max-w-6xl' : ''}`}>
      <Refresca onListo={() => tick((x) => x + 1)} />
      <Corriendo path={loc.pathname} />
      <main key={loc.pathname} className={loc.pathname === '/' ? '' : `${dir > 0 ? 'enter-r' : 'enter-l'} ${showKiara ? 'pb-12' : ''}`}>
        <Routes>
          <Route path="/" element={<Inicio onKiara={openClaude} mode={mode} />} />
          <Route path="/dia" element={<MiDia onKiara={openClaude} />} />
          <Route path="/dia/semana" element={<Semana onKiara={openClaude} />} />
          <Route path="/dia/mes" element={<Calendario />} />
          <Route path="/habitos" element={<Habitos onKiara={openClaude} />} />
          <Route path="/habitos/:id" element={<HabitoDetalle onKiara={openClaude} />} />
          <Route path="/aventura" element={<Aventura />} />
          <Route path="/anio" element={<Anio />} />
          <Route path="/planes" element={<Planes />} />
          <Route path="/analiticos" element={<Analiticos />} />
          <Route path="/ayuda" element={<Ayuda />} />
          <Route path="/ayuda/ahora" element={<Ahora />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/ajustes" element={<Ajustes />} />
          <Route path="/noche" element={<Noche />} />
          <Route path="/seguridad" element={<Navigate to="/ayuda" replace />} />
          <Route path="/seguridad/ahora" element={<Navigate to="/ayuda/ahora" replace />} />
          <Route path="/bajon" element={<Navigate to="/ayuda" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Kiara: presencia discreta y botón a Claude */}
      <div
        className={`kiara-float fixed right-[max(14px,calc(50%-280px))] lg:right-4 bottom-[calc(96px+env(safe-area-inset-bottom))] z-30 origin-bottom-right transition-[transform,opacity] duration-500 ease-[var(--ease)] ${showKiara ? '' : 'pointer-events-none translate-y-3 opacity-0'} ${showKiara && scrolling ? 'pointer-events-none translate-y-2 opacity-25' : ''} ${cur === 2 ? 'scale-[.62]' : ''}`}
      >
        <Kiara h={96} onClick={openClaude} paused={!showKiara} label="Kiara. Tócala; para hablar con Claude usa el botón que aparece" />
      </div>

      {/* Aviso con deshacer */}
      <div
        role="status"
        className={`fixed inset-x-4 top-[calc(8px+env(safe-area-inset-top))] z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-[18px] bg-ink px-4 py-3 text-[16px] text-[var(--paper)] transition-[opacity,transform] duration-300 ${t ? '' : 'pointer-events-none -translate-y-3 opacity-0'}`}
      >
        <span>{t?.text}</span>
        {t?.undo && (
          <button
            className="min-h-8 font-medium underline underline-offset-4"
            onClick={() => {
              t.undo?.()
              dismiss()
            }}
          >
            Deshacer
          </button>
        )}
      </div>

      <Hallazgo />
      <ClaudeSheet open={claude} onClose={() => setClaude(false)} />

      <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-card pb-[max(16px,env(safe-area-inset-bottom))]">
        <div className="relative mx-auto grid max-w-xl grid-cols-6 px-1 pt-1.5">
          <span
            aria-hidden="true"
            className="absolute top-1.5 left-1 h-[54px] w-[calc((100%-8px)/6)] rounded-[16px] border-2 border-[color-mix(in_oklab,var(--accent)_45%,transparent)] bg-soft transition-[transform,opacity] duration-[360ms] ease-[var(--ease)]"
            style={{ transform: `translateX(${Math.max(cur, 0) * 100}%)`, opacity: cur < 0 ? 0 : 1 }}
          />
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              onClick={(e) => {
                if (loc.pathname === n.to) {
                  e.preventDefault()
                  nav(n.to)
                }
              }}
              className={({ isActive }) => `relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[11.5px] leading-none font-medium transition-colors ${isActive ? 'text-accent' : 'text-mute'}`}
            >
              <NavIcon name={n.icon} className="size-7" />
              <span className="tracking-[-0.01em]">{n.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

export default function App() {
  useState(() => {
    bootstrap()
    return 0
  })
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
