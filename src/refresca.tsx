// Jalar para actualizar: desde arriba hacia abajo, o al final de la página hacia arriba.
import { useEffect, useRef, useState } from 'react'
import { sync } from './store'
import { toast } from './toast'

const TOPE = 78
/** ¿Hay una versión nueva publicada? Compara el archivo principal con el que está corriendo. */
async function nueva() {
  const r = await fetch(`./index.html?r=${Date.now()}`, { cache: 'no-store' })
  if (!r.ok) throw new Error('sin respuesta')
  const src = /assets\/index-[\w-]+\.js/.exec(await r.text())?.[0]
  return !!src && ![...document.scripts].some((s) => s.src.includes(src))
}
const escribiendo = () => [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('textarea, form input')].some((x) => x.value.trim() && x.offsetParent)

export async function actualiza() {
  if (!navigator.onLine) return toast('Sin internet. Lo tuyo sigue guardado aquí')
  try {
    const [hay] = await Promise.all([nueva(), sync(), navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {})])
    if (hay && !escribiendo()) return location.reload()
    toast(hay ? 'Hay versión nueva. Guarda lo que escribes y vuelve a jalar' : 'Todo al día')
  } catch {
    toast('No se pudo revisar. Lo tuyo sigue guardado aquí')
  }
}

export function Refresca({ onListo }: { onListo: () => void }) {
  const [y, setY] = useState(0) // positivo: jalas de arriba; negativo: desde el final
  const [va, setVa] = useState(false)
  const r = useRef({ y0: 0, x0: 0, modo: 0 as 0 | 1 | -1, y: 0, va: false })
  const fin = useRef(onListo)
  fin.current = onListo
  useEffect(() => {
    const s = r.current
    const abajo = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 2
    const start = (e: TouchEvent) => {
      s.modo = 0
      if (s.va || e.touches.length > 1 || (e.target as HTMLElement).closest('[role=dialog],[role=slider],input,textarea,canvas,.overflow-x-auto,.carta')) return
      s.y0 = e.touches[0].clientY
      s.x0 = e.touches[0].clientX
      s.modo = scrollY <= 0 ? 1 : abajo() ? -1 : 0
    }
    const move = (e: TouchEvent) => {
      if (!s.modo) return
      const dy = e.touches[0].clientY - s.y0
      if (!s.y && Math.abs(e.touches[0].clientX - s.x0) > Math.abs(dy)) return void (s.modo = 0)
      // En una página corta se puede jalar hacia los dos lados
      if (s.modo === 1 && dy < 0 && !s.y && abajo()) s.modo = -1
      const v = dy * s.modo
      if (v <= 0) {
        if (s.y) setY((s.y = 0))
        return
      }
      if (e.cancelable) e.preventDefault()
      s.y = Math.min(120, v * 0.5) * s.modo
      setY(s.y)
    }
    const end = () => {
      const ok = Math.abs(s.y) >= TOPE
      if (!s.modo || !ok) {
        s.y = 0
        s.modo = 0
        return setY(0)
      }
      s.va = true
      setVa(true)
      setY(TOPE * 0.8 * s.modo)
      const t0 = Date.now()
      void actualiza().finally(() =>
        setTimeout(() => {
          s.va = false
          s.y = 0
          s.modo = 0
          setVa(false)
          setY(0)
          fin.current()
        }, Math.max(0, 650 - (Date.now() - t0))),
      )
    }
    addEventListener('touchstart', start, { passive: true })
    addEventListener('touchmove', move, { passive: false })
    addEventListener('touchend', end)
    addEventListener('touchcancel', end)
    return () => {
      removeEventListener('touchstart', start)
      removeEventListener('touchmove', move)
      removeEventListener('touchend', end)
      removeEventListener('touchcancel', end)
    }
  }, [])
  const on = Math.abs(y) >= TOPE
  return (
    <div role="status" aria-label={va ? 'Actualizando' : undefined} className={`pointer-events-none fixed inset-x-0 z-40 grid place-items-center ${y >= 0 ? 'top-[env(safe-area-inset-top)]' : 'bottom-[calc(84px+env(safe-area-inset-bottom))]'}`} style={{ transform: `translateY(${y >= 0 ? y - 56 : y + 56}px)`, opacity: Math.min(1, Math.abs(y) / 40), transition: r.current.modo && !va ? 'none' : 'transform .3s var(--ease), opacity .3s' }}>
      <span className="flex items-center gap-2 rounded-full border-2 border-line bg-card py-1.5 pr-4 pl-1.5 text-[15px] font-medium">
        {/* La pelota de Kiara: rueda mientras jalas */}
        <svg viewBox="0 0 40 40" className={`size-9 ${va ? 'rueda' : ''}`} style={va ? undefined : { transform: `rotate(${y * 3}deg)` }} aria-hidden="true">
          <circle cx="20" cy="20" r="17" fill="#ffc53d" stroke="#d99a14" strokeWidth="2.5" />
          <path d="M7 10q10 10 0 20M33 10q-10 10 0 20" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </svg>
        {va ? 'Actualizando' : on ? 'Suelta' : 'Jala para actualizar'}
      </span>
    </div>
  )
}
