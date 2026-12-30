// El día como camino: baja de la mañana a la noche, un nivel por hábito. Lo que toca ahora brinca.
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { putItem, removeEvent, removeItem, today, type AppData } from './data'
import { boolId } from './domain'
import { Ahora, cueDe, pendientes } from './ahora'
import { SIN_PRESION, faltas, type Turno } from './metodo'
import { destapadas, dias, nivel, OBJETOS } from './aventura'
import { entriesFor, part, type Entry } from './timeline'
import { ml } from './metrics'
import { usePlanes, useSaltos } from './data'
import { color } from './habitos/comun'
import { Momento } from './habitos/gastos'
import { Objeto } from './habitos/objetos'
import { Check } from './ui'
import { Kiara } from './Kiara'
import { toast } from './toast'

const ESCENA: Record<string, { cielo: string; loma: string; loma2: string; letra: string }> = {
  Mañana: { cielo: '#bdeafd', loma: '#8fdc8a', loma2: '#5fc46f', letra: '#17506b' },
  Tarde: { cielo: '#ffd9a0', loma: '#f7a85c', loma2: '#e9843f', letra: '#7a3310' },
  Noche: { cielo: '#27306f', loma: '#3b4796', loma2: '#1d2458', letra: '#ffffff' },
  'Sin hora': { cielo: '#e8f6f7', loma: '#bfe6e3', loma2: '#94d3cf', letra: '#0b5a55' },
}
/** El paisaje de cada parte del día, detrás de los niveles. */
function Paisaje({ p }: { p: string }) {
  const e = ESCENA[p]
  const noche = p === 'Noche'
  const nube = (x: number, y: number, k = 1) => <path key={`${x}${y}`} d="M0 20a12 12 0 0 1 23-6 11 11 0 0 1 17 8 7 7 0 0 1-2 14H5A8 8 0 0 1 0 20z" transform={`translate(${x} ${y}) scale(${k})`} fill="#fff" opacity=".85" />
  return (
    <>
      <svg viewBox="0 0 360 120" preserveAspectRatio="xMidYMin slice" className="absolute inset-x-0 top-0 h-[120px] w-full" aria-hidden="true">
        {noche ? (
          <>
            {[[30, 74], [84, 98], [170, 20], [214, 60], [330, 88], [250, 24]].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="2.2" fill="#fff" opacity=".85" />
            ))}
            <path d="M300 16a26 26 0 1 0 22 41 22 22 0 0 1-22-41z" fill="#ffe08a" />
          </>
        ) : (
          <>
            <circle cx="312" cy="38" r="22" fill={p === 'Tarde' ? '#ff7d4d' : '#ffc53d'} />
            <circle cx="312" cy="38" r="31" fill="none" stroke={p === 'Tarde' ? '#ff7d4d' : '#ffc53d'} strokeWidth="5" strokeDasharray="3 13.2" strokeLinecap="round" />
            {nube(196, 14, 0.9)}
            {nube(16, 78, 0.7)}
          </>
        )}
      </svg>
      <svg viewBox="0 0 360 130" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-[130px] w-full" aria-hidden="true">
        <path d="M0 62Q70 14 150 46T290 34T360 50V130H0Z" fill={e.loma} />
        <g fill={noche ? '#17204d' : '#2f8f57'}>
          <path d="M20 66l12-34 12 34zM40 70l9-25 9 25zM306 58l12-36 12 36zM328 62l9-26 9 26z" />
          <path d="M30 64h4v9h-4zM316 56h4v9h-4z" fill={noche ? '#0f1638' : '#7a4a2a'} />
        </g>
        <path d="M0 104Q90 70 190 96T360 88V130H0Z" fill={e.loma2} />
        {!noche && [[60, 112], [130, 106], [232, 112], [300, 106]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r="3.4" fill={i % 2 ? '#fff' : '#ffe08a'} />)}
      </svg>
    </>
  )
}

const OX = [0, 46, 62, 34, -14, -52, -62, -30]
const hm = (t: string) => (t ? `${((Number(t.slice(0, 2)) + 11) % 12) + 1}:${t.slice(3, 5)}` : 'Sin hora')

/** Botón redondo con canto: un nivel del camino. */
function Nivel({ c, on, gris, brinca, chico, label, onClick, children }: { c?: string; on?: boolean; gris?: boolean; brinca?: boolean; chico?: boolean; label: string; onClick: () => void; children: ReactNode }) {
  const z = chico ? 58 : 78
  return (
    <button type="button" aria-label={label} onClick={onClick} className={`relative shrink-0 rounded-full transition-transform active:translate-y-1 ${brinca ? 'brinca' : ''}`} style={{ width: z, height: z + 7, ...(c ? color(c) : {}) }}>
      {brinca && <i aria-hidden="true" className="absolute -inset-2.5 rounded-full border-[5px]" style={{ borderColor: c, opacity: 0.35, height: z + 20 }} />}
      <span className="absolute inset-0 rounded-full" style={{ background: gris ? '#b9c6d3' : c ? `color-mix(in oklab, ${c} 66%, black)` : 'var(--sol-edge)' }} />
      <span className="absolute inset-x-0 top-0 grid place-items-center overflow-hidden rounded-full" style={{ height: z, background: gris ? '#e6edf3' : (c ?? 'var(--sol)') }}>
        <i aria-hidden="true" className="absolute -top-2 -left-3 h-[130%] w-7 rotate-[24deg] bg-white/20" />
        {children}
      </span>
      {on && (
        <span className="absolute -right-1 -bottom-0.5 grid size-8 place-items-center rounded-full border-[3px] border-white bg-sol [&_svg]:size-4 [&_svg]:fill-none [&_svg]:stroke-[#2c3a4b] [&_svg]:stroke-[3.4]">
          <Check />
        </span>
      )}
    </button>
  )
}

/** Hoja que sube desde abajo. */
export function Hoja({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [open, onClose])
  if (!open) return null
  // Fuera de la pantalla que entra animada: así nada la tapa
  return createPortal(
    <div className="fixed inset-0 z-40 grid items-end lg:place-items-center">
      <button aria-label="Cerrar" className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={label} className="sube relative mx-auto max-h-[88dvh] w-full max-w-xl overflow-auto rounded-t-[30px] bg-card px-4 pt-3 pb-[max(22px,env(safe-area-inset-bottom))] lg:rounded-[30px]">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line lg:hidden" />
        {children}
      </div>
    </div>,
    document.body,
  )
}

type Sel = { k: 'h'; t: Turno; hecho: boolean } | { k: 'i' | 'e'; id: string }
export function Camino({ d, date, onKiara }: { d: AppData; date: string; onKiara: () => void }) {
  const t = today()
  const planes = usePlanes()
  const saltos = useSaltos().filter((s) => s.date === date).map((s) => s.habit)
  const [sel, setSel] = useState<Sel>()
  const entries = entriesFor(d, date, date === t).filter((e) => !(e.kind === 'item' && e.top))
  const pend = pendientes(d, date)
  const listo = (e: Entry) => e.kind === 'habit' && !!pend.find((p) => p.habit === e.habit && p.half === e.half)?.hecho
  const now = new Date()
  const hh = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  // El nivel que brinca: lo último que ya tocaba y falta; si no hay, lo primero que viene
  const faltan = entries.map((e, i) => ({ e, i })).filter(({ e }) => e.kind === 'habit' && !listo(e) && !saltos.includes(e.habit))
  const aqui = date === t ? ([...faltan].reverse().find(({ e }) => e.time <= hh)?.i ?? faltan[0]?.i ?? -1) : -1
  const nodo = (e: Entry, i: number) => {
    const x = OX[i % OX.length]
    const noche = part(e.time) === 'Noche'
    const sig = entries[i + 1] && part(entries[i + 1].time) === part(e.time) ? OX[(i + 1) % OX.length] : undefined
    const der = x <= 0
    let boton: ReactNode
    let tit = ''
    let sub = ''
    if (e.kind === 'home') {
      tit = 'Llegué a casa'
      sub = 'La noche la arrancas tú'
      boton = (
        <Link to="/noche" aria-label="Llegué a casa" className="relative block h-[65px] w-[58px] shrink-0 rounded-[20px] bg-[#8d6bd9]">
          <span className="absolute inset-x-0 top-0 grid h-[58px] place-items-center rounded-[20px] bg-[#b394f4]">
            <svg viewBox="0 0 32 32" className="size-9" aria-hidden="true">
              <path d="M4 16L16 5l12 11v11H4z" fill="#fff" />
              <path d="M13 27v-8h6v8z" fill="#8d6bd9" />
            </svg>
          </span>
        </Link>
      )
    } else if (e.kind === 'eleccion') {
      const c = d.habits.gastos.color
      tit = e.title
      sub = e.done ? 'Ya lo viste' : 'Lo elegiste en Gastos'
      boton = (
        <Nivel chico c={c} on={e.done} label={`${e.title}, ${hm(e.time)}: ${e.done ? 'visto' : 'lo elegiste en Gastos'}`} onClick={() => setSel({ k: 'e', id: e.id })}>
          <span className="enblanco" style={{ ['--borde' as string]: `color-mix(in oklab, ${c} 62%, black)` }}>
            <Objeto id="gastos" nivel={1} className="w-9" />
          </span>
        </Nivel>
      )
    } else if (e.kind === 'item') {
      tit = e.title
      sub = e.done ? 'Hecho' : 'Pendiente'
      boton = (
        <Nivel chico c={e.done ? undefined : '#5b7089'} on={e.done} label={`${e.title}: ${e.done ? 'hecho' : 'pendiente'}`} onClick={() => setSel({ k: 'i', id: e.id })}>
          <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z" fill="#fff" />
          </svg>
        </Nivel>
      )
    } else {
      const h = d.habits[e.habit]
      const on = listo(e)
      const no = saltos.includes(e.habit) && !on
      tit = h.name
      sub = on ? 'Listo' : no ? 'Hoy no' : e.half === 'pm' ? 'Rutina de noche' : cueDe(d, e.habit, planes[e.habit], date)
      const gris = !on && (no || (date === t && i !== aqui && e.time > hh))
      boton = (
        <Nivel
          c={h.color}
          on={on}
          gris={gris}
          brinca={i === aqui}
          label={`${h.name}, ${hm(e.time)}: ${on ? 'listo' : 'por hacer'}`}
          onClick={() => setSel({ k: 'h', hecho: on, t: { habit: e.habit, half: e.half, time: e.time, ya: e.time <= hh || date < t, vuelve: SIN_PRESION.includes(e.habit) ? 0 : faltas(d, e.habit, date, t) } })}
        >
          <span className={gris ? 'opacity-50 grayscale' : 'enblanco'} style={{ ['--borde' as string]: `color-mix(in oklab, ${h.color} 62%, black)` }}>
            <Objeto id={e.habit} nivel={1} className="w-[50px]" />
          </span>
        </Nivel>
      )
    }
    return (
      <li key={`${e.kind}-${e.time}-${i}`} className="relative flex min-h-[104px] items-center justify-center">
        {sig !== undefined && (
          // Vereda hacia el siguiente nivel
          <svg viewBox="-110 0 220 104" className="pointer-events-none absolute top-1/2 left-1/2 h-[104px] w-[220px] -translate-x-1/2" aria-hidden="true">
            <path d={`M${x} 0C${x} 52 ${sig} 52 ${sig} 104`} fill="none" stroke="#fff" strokeWidth="13" strokeLinecap="round" strokeDasharray="1 21" opacity={noche ? 0.35 : 0.8} />
          </svg>
        )}
        <div className="relative" style={{ transform: `translateX(${x}px)` }}>
          {boton}
          {i === aqui && (
            <div className={`absolute bottom-0 ${der ? 'right-[calc(100%+6px)]' : 'left-[calc(100%+6px)]'}`}>
              <Kiara h={62} onClick={onKiara} label="Kiara te espera aquí" />
            </div>
          )}
          <div style={{ width: `min(150px, calc(50cqw + ${Math.abs(x) - 64}px))` }} className={`absolute top-1/2 -translate-y-1/2 leading-tight ${der ? 'left-[calc(100%+16px)]' : 'right-[calc(100%+16px)] text-right'}`}>
            <span className="block text-[14px] font-medium">{hm(e.time)}</span>
            <span className={`font-display text-[19px] leading-[1.05] ${e.kind === 'eleccion' ? 'line-clamp-3' : 'block'}`}>{tit}</span>
            <span className="block text-[14px]">{sub}</span>
          </div>
        </div>
      </li>
    )
  }
  const partes = [...new Set(entries.map((e) => part(e.time)))]
  const el = sel?.k === 'e' ? d.elecciones.find((x) => x.id === sel.id) : undefined
  const it = sel?.k === 'i' ? d.items.find((x) => x.id === sel.id) : undefined
  return (
    <>
      <div className="space-y-3">
        {partes.map((p) => (
          <section key={p} className="paisaje relative isolate overflow-hidden rounded-[30px] pt-4 pb-[98px]" style={{ background: ESCENA[p].cielo, color: ESCENA[p].letra }}>
            <div className="absolute inset-0 -z-10">
              <Paisaje p={p} />
            </div>
            <h3 className="px-5 font-display text-[30px] leading-none">{p}</h3>
            <ol className="@container pt-4">{entries.map((e, i) => (part(e.time) === p ? nodo(e, i) : null))}</ol>
          </section>
        ))}
      </div>
      <Hoja open={!!sel} onClose={() => setSel(undefined)} label={sel?.k === 'h' ? d.habits[sel.t.habit].name : el ? 'Lo que elegiste' : (it?.data.title ?? 'Pendiente')}>
        {sel?.k === 'h' &&
          (sel.hecho ? (
            <div className="hab text-center" style={color(d.habits[sel.t.habit].color)}>
              <Objeto id={sel.t.habit} nivel={Math.max(1, nivel(dias(d, sel.t.habit, t)))} className="mx-auto w-24" />
              <p className="mt-2 font-display text-[28px] leading-none">{d.habits[sel.t.habit].name}, listo</p>
              <Link to={`/habitos/${sel.t.habit}${date === t ? '' : `?d=${date}`}`} className="h-big mt-5 flex items-center justify-center">
                Abrir
              </Link>
              {sel.t.habit !== 'skincare' && d.eventRows.some((r) => r.id === boolId(sel.t.habit, date)) && (
                <button
                  className="mt-1 min-h-12 text-ink2 underline underline-offset-4"
                  onClick={() => {
                    const h = sel.t.habit
                    const was = d.eventRows.find((r) => r.id === boolId(h, date))
                    removeEvent(boolId(h, date))
                    setSel(undefined)
                    if (was) toast(`${d.habits[h].name}: deshecho`)
                  }}
                >
                  Deshacer
                </button>
              )}
            </div>
          ) : (
            <Ahora d={d} date={date} solo={sel.t} onFin={() => setSel(undefined)} />
          ))}
        {el && <Momento x={el} d={d} date={date} now={hh} onFin={() => setSel(undefined)} />}
        {it && (
          <div className="text-center">
            <p className="font-display text-[26px] leading-tight">{it.data.title}</p>
            <button
              className="mt-5 min-h-14 w-full rounded-[18px] bg-accent text-[18px] text-[var(--on-accent)]"
              onClick={() => {
                putItem(it.id, { ...it.data, done: !it.data.done })
                setSel(undefined)
              }}
            >
              {it.data.done ? 'Marcar como pendiente' : 'Hecho'}
            </button>
            <button
              className="mt-1 min-h-12 text-ink2 underline underline-offset-4"
              onClick={() => {
                removeItem(it.id)
                toast('Quitado', () => putItem(it.id, it.data))
                setSel(undefined)
              }}
            >
              Quitar
            </button>
          </div>
        )}
      </Hoja>
    </>
  )
}

/** Lo que llevas ganado, siempre arriba. */
export function Marcador({ d }: { d: AppData }) {
  const t = today()
  const obj = Object.keys(OBJETOS).filter((id) => nivel(dias(d, id, t))).length
  const S = ({ to, n, l, children }: { to: string; n: ReactNode; l: string; children: ReactNode }) => (
    <Link to={to} aria-label={l} className="flex min-h-11 items-center gap-1.5 font-display text-[19px] leading-none">
      <svg viewBox="0 0 28 28" className="size-7" aria-hidden="true">
        {children}
      </svg>
      {n}
    </Link>
  )
  const l = ml(d.events, t) / 1000
  return (
    <div className="flex items-center gap-4">
      <S to="/aventura" n={destapadas(d, t)} l={`${destapadas(d, t)} casillas del mapa`}>
        <path d="M2 6l8-3 8 3 8-3v19l-8 3-8-3-8 3z" fill="#4cb85c" />
        <path d="M10 3v19l8 3V6z" fill="#8be08f" />
        <path d="M6 16q4-6 8-2t8-5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="1 4.5" />
      </S>
      <S to="/aventura" n={obj} l={`${obj} de 14 objetos`}>
        <path d="M9 8V6a5 5 0 0 1 10 0v2" fill="none" stroke="#a8501c" strokeWidth="2.6" />
        <rect x="4" y="8" width="20" height="17" rx="6" fill="#e5823a" />
        <rect x="8" y="15" width="12" height="7" rx="2.5" fill="#ffd08a" />
      </S>
      <S to="/habitos/agua" n={Number(l.toFixed(1))} l={`${l} litros hoy`}>
        <path d="M14 2s9 10 9 16a9 9 0 0 1-18 0C5 12 14 2 14 2z" fill="#2aa4f4" />
        <path d="M9 18a5 5 0 0 0 4 5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".8" />
      </S>
    </div>
  )
}
