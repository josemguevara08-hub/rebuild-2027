import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Hoy from './pages/Hoy'
import Noche from './pages/Noche'
import Bajon from './pages/Bajon'
import Seguridad, { Ahora } from './pages/Seguridad'
import Ajustes from './pages/Ajustes'
import { useSyncStatus } from './store'
import { isNight } from './util'

const NAV = [
  { to: '/', label: 'Hoy' },
  { to: '/noche', label: 'Noche' },
  { to: '/bajon', label: 'Bajón' },
  { to: '/ajustes', label: 'Ajustes' },
]

/** Día de 7 am a 7 pm; noche morada el resto. Se puede forzar con ?modo=dia|noche (para pruebas). */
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
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'noche' ? '#23123d' : '#9fdcff')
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
  const mode = useMode()
  const status = useSyncStatus()
  const statusLabel = { local: 'Solo en este dispositivo', syncing: 'Sincronizando…', ok: 'Respaldado', error: 'Sin respaldo ahorita' }[status]
  return (
    <div className={`min-h-dvh ${mode === 'noche' ? 'stars' : ''}`}>
      <div className="mx-auto max-w-xl px-4 pt-[env(safe-area-inset-top)] pb-32">
        <ScrollTop />
        <header className="flex items-center justify-between gap-3 py-3">
          <Link to="/" className="font-display text-[22px] tracking-wider">
            Rebuild <span className="text-gum">2027</span>
          </Link>
          {/* Acceso permanente al plan de seguridad. */}
          <Link to="/seguridad" className="toon-sm press inline-flex min-h-10 items-center bg-card px-3.5 text-[15px] font-semibold text-alert">
            Seguridad
          </Link>
        </header>
        <main>
          <Routes>
            <Route path="/" element={<Hoy />} />
            <Route path="/noche" element={<Noche />} />
            <Route path="/bajon" element={<Bajon />} />
            <Route path="/seguridad" element={<Seguridad />} />
            <Route path="/seguridad/ahora" element={<Ahora />} />
            <Route path="/ajustes" element={<Ajustes />} />
            <Route path="*" element={<Hoy />} />
          </Routes>
          <p className="mt-10 text-center text-[13px] text-mute">{statusLabel}</p>
        </main>
      </div>

      <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-10 px-3 pb-[max(10px,env(safe-area-inset-bottom))]">
        <div className="toon mx-auto grid max-w-xl grid-cols-4 overflow-hidden p-1.5">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `flex h-12 items-center justify-center rounded-[14px] text-[15px] font-semibold ${isActive ? 'bg-sun text-[#2d1f47]' : 'text-mute'}`
              }
            >
              {n.label}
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
