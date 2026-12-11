import { HashRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Hoy from './pages/Hoy'
import Noche from './pages/Noche'
import Ayuda, { Ahora } from './pages/Seguridad'
import Ajustes from './pages/Ajustes'
import { useSyncStatus } from './store'
import { isNight } from './util'

const NAV = [
  { to: '/', label: 'Hoy' },
  { to: '/noche', label: 'Noche' },
  { to: '/ajustes', label: 'Ajustes' },
]

/** Kraft de 7 am a 7 pm; grafito el resto. Se puede forzar con ?modo=dia|noche (para pruebas). */
function useMode() {
  const forced = new URLSearchParams(location.search).get('modo')
  const calc = () => (forced === 'dia' || forced === 'noche' ? forced : isNight() ? 'noche' : 'dia')
  const [mode, setMode] = useState(calc)
  useEffect(() => {
    const t = setInterval(() => setMode(calc()), 60_000)
    return () => clearInterval(t)
  })
  useEffect(() => {
    document.documentElement.dataset.mode = mode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'noche' ? '#1d2125' : '#d6c29c')
  }, [mode])
  return mode
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Shell() {
  useMode()
  const status = useSyncStatus()
  const statusLabel = { local: 'Guardado solo en este teléfono', syncing: 'Respaldando…', ok: 'Respaldado', error: 'Sin respaldo por ahora; se reintenta solo' }[status]
  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-xl px-4 pt-[env(safe-area-inset-top)] pb-28">
        <ScrollTop />
        <header className="flex items-center justify-between gap-3 py-3">
          <Link to="/" className="font-display text-[26px] leading-none">
            Rebuild 2027
          </Link>
          {/* Acceso permanente a ayuda y plan de seguridad, discreto. */}
          <Link to="/ayuda" className="tab inline-flex min-h-10 items-center bg-card px-3.5 text-[15px] font-semibold">
            Ayuda
          </Link>
        </header>
        <main>
          <Routes>
            <Route path="/" element={<Hoy />} />
            <Route path="/noche" element={<Noche />} />
            <Route path="/ayuda" element={<Ayuda />} />
            <Route path="/ayuda/ahora" element={<Ahora />} />
            <Route path="/seguridad" element={<Navigate to="/ayuda" replace />} />
            <Route path="/seguridad/ahora" element={<Navigate to="/ayuda/ahora" replace />} />
            <Route path="/bajon" element={<Navigate to="/ayuda" replace />} />
            <Route path="/ajustes" element={<Ajustes />} />
            <Route path="*" element={<Hoy />} />
          </Routes>
          <p className="mt-10 text-center text-[14px] text-mute">{statusLabel}</p>
        </main>
      </div>

      <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-10 border-t-2 border-line bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-xl grid-cols-3">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) => `flex h-14 items-center justify-center font-display text-[22px] ${isActive ? 'text-signal' : 'text-mute'}`}
            >
              {({ isActive }) => <span className={isActive ? 'marker' : ''}>{n.label}</span>}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
