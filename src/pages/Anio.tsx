// Un año de pasos chicos: arrastras la fecha y ves en qué se convierte, contando días que no salen.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { today, useData } from '../data'
import { addDays } from '../domain'
import { Brand, st } from '../ui'
import { Pick, color, fecha, useCard } from '../habitos/comun'
import { LIBRO } from '../habitos/oficio'
import { Vivo } from '../habitos/objetos'

const h1 = (m: number) => (m < 60 ? `${Math.round(m)} minutos` : `${Math.round(m / 60).toLocaleString('es-MX')} ${Math.round(m / 60) === 1 ? 'hora' : 'horas'}`)
const pl = (n: number, a: string, b: string) => `${Math.round(n).toLocaleString('es-MX')} ${Math.round(n) === 1 ? a : b}`
type Paso = { id: string; ops: number[]; u: string; por: 'día' | 'semana'; res: (total: number) => [string, string] }
const PASOS: Paso[] = [
  { id: 'libros', ops: [5, 10, 15, 25], u: 'Páginas', por: 'día', res: (x) => [pl(x, 'página', 'páginas'), x >= LIBRO.total ? `Como ${pl(Math.floor(x / LIBRO.total), 'libro', 'libros')} del tamaño de Kitchen Confidential` : 'Camino al siguiente libro'] },
  { id: 'meditar', ops: [1, 3, 5, 10], u: 'Minutos', por: 'día', res: (x) => [h1(x), 'De pausa antes de contestar'] },
  { id: 'frances', ops: [1, 2, 3, 5], u: 'Frases', por: 'día', res: (x) => [pl(x, 'frase dicha', 'frases dichas'), 'En voz alta, no solo en la cabeza'] },
  { id: 'diario', ops: [1, 2, 3, 5], u: 'Líneas', por: 'día', res: (x) => [pl(x, 'línea', 'líneas'), x >= 25 ? `Unas ${pl(x / 25, 'página', 'páginas')} de tu propia historia` : 'Las primeras de tu historia'] },
  { id: 'gracias', ops: [1, 2, 3, 5], u: 'Papelitos', por: 'día', res: (x) => [pl(x, 'papelito', 'papelitos'), 'Para sacar uno cuando haga falta'] },
  { id: 'ejercicio', ops: [2, 3, 4, 5], u: 'Sesiones', por: 'semana', res: (x) => [pl(x, 'sesión', 'sesiones'), 'De técnica cada vez más cómoda'] },
  { id: 'ukelele', ops: [20, 40, 60, 90], u: 'Minutos', por: 'semana', res: (x) => [h1(x), 'Con el ukelele en las manos'] },
]
export default function Anio() {
  const d = useData()
  const nav = useNavigate()
  const [dias, setDias] = useState(365)
  const [c, setC] = useCard<{ pasos: Record<string, number>; real: boolean }>('anio', { pasos: {}, real: true })
  const f = c.real ? 6 / 7 : 1
  return (
    <div className="space-y-3 px-5 pb-40">
      <div className="flex items-center justify-between">
        <button onClick={() => nav('/habitos')} className="flex min-h-11 items-center pr-4 text-ink2">
          ‹ Hábitos
        </button>
        <Brand />
      </div>
      <h1 {...st(0)} className="st font-display text-[32px] leading-tight tracking-[-0.02em]">
        Un año de pasos chicos
      </h1>
      <section className="sticky top-0 z-10 rounded-[20px] bg-band p-4 text-[var(--band-ink)]">
        <p className="text-[15px] text-[var(--band-mute)]">Para el</p>
        <p className="font-display text-[26px] leading-tight">{fecha(addDays(today(), dias), { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <input type="range" min={7} max={365} value={dias} aria-label="Hasta qué día" aria-valuetext={`${dias} días`} onChange={(e) => setDias(Number(e.target.value))} className="mt-1 h-11 w-full" style={{ accentColor: 'var(--rose)' }} />
        <label className="flex min-h-11 items-center gap-3 text-[15px]">
          <input type="checkbox" checked={c.real} onChange={(e) => setC({ real: e.target.checked })} className="size-5" style={{ accentColor: 'var(--rose)' }} />
          Contar un día libre por semana
        </label>
      </section>
      {PASOS.map((p) => {
        const h = d.habits[p.id]
        const n = c.pasos[p.id] ?? p.ops[1]
        // Lo semanal ya trae sus días libres
        const [big, small] = p.res(p.por === 'día' ? n * dias * f : (n * dias) / 7)
        const v = dias / 365
        return (
          <section key={p.id} className="hab rounded-[20px] bg-[var(--h-tint)] p-4" style={color(h.color)}>
            <div className="flex items-center gap-4">
              <div className="w-20 shrink-0">
                <Vivo id={p.id} x={{ n: p.id === 'gracias' ? 42 * v : p.id === 'ejercicio' ? Math.ceil(5 * v) : Math.ceil(2 * v), v, on: [], title: '' }} className="h-16 w-full" />
              </div>
              <div>
                <p className="text-[15px] text-ink2">{h.name}</p>
                <p className="font-display text-[25px] leading-tight">{big}</p>
                <p className="text-[14px] text-ink2">{small}</p>
              </div>
            </div>
            <p className="mt-3 mb-1.5 text-[14px] text-ink2">
              {p.u} {p.por === 'día' ? 'al día' : 'a la semana'}
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {p.ops.map((o) => (
                <Pick key={o} on={o === n} onClick={() => setC({ pasos: { ...c.pasos, [p.id]: o } })}>
                  {o}
                </Pick>
              ))}
            </div>
          </section>
        )
      })}
      <p className="text-[14px] text-mute">Es una cuenta, no un pronóstico. Tus registros reales viven en Analíticos</p>
    </div>
  )
}
