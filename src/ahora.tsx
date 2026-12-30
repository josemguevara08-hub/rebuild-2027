// Ahora: una sola cosa a la vez, con su botón. Lo demás espera su turno.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SKIN, addNote, addTake, avanzaLibro, conDeshacer, dropNote, esDificil, patchDay, removeEvent, savePlan, setDay, setDificil, setLuego, setMomento, setSalto, setSkin, skinDone, today, turnos, usePlanes, useSaltos, type AppData, type Note } from './data'
import { addDays, boolId, dow } from './domain'
import { ETAPA, METODO, MOTIVOS, SIN_PRESION, arraigo, fila, hhmm, mazo, min, TRAGOS, type Motivo, type Plan, type Turno } from './metodo'
import { ml, scheduleOn } from './metrics'
import { NOMBRE_NIVEL, OBJETOS, dias, nivel, siguiente } from './aventura'
import { papelitos } from './registro'
import { read, useRows } from './store'
import { entriesFor } from './timeline'
import { kiara } from './Kiara'
import { toast } from './toast'
import { usePrefs } from './App'
import { arranca, audio, color, logro, reloj, tono, useTimer } from './habitos/comun'
import { CIELO, PISTAS } from './habitos/mente'
import { FRASES, di } from './habitos/oficio'
import { TECNICA } from './habitos/cuerpo'
import { Objeto, Vivo } from './habitos/objetos'
import { revisada } from './eleccion'
import { Momento, Revisar, useMomento } from './habitos/gastos'
import { vivo } from './habitos/tarjeta'

/** Lo que dispara el hábito, en tus palabras o según la hora que ya tiene. */
export function cueDe(d: AppData, id: string, plan: Plan = {}, date = today()) {
  const t = scheduleOn(d.schedules, id, date)?.time
  return plan.cue || METODO[id].cues.find((c) => c[1] === t)?.[0] || (t ? `A las ${t}` : METODO[id].cues[0][1] ? '' : METODO[id].cues[0][0])
}
export const minus = (x: string) => x.charAt(0).toLowerCase() + x.slice(1)

/** Lo de hoy que pide un registro, con su hora y si ya quedó. */
export function pendientes(d: AppData, date: string) {
  const ev = (h: string) => d.events.find((e) => e.habit === h && e.date === date)
  const out = entriesFor(d, date, false).flatMap((e) => {
    if (e.kind !== 'habit') return []
    const c = e.half && { ...SKIN, ...read<typeof SKIN>('card', 'skincare') }[e.half]
    const hecho = c ? c.every((x) => skinDone(ev('skincare'), e.half!, c).includes(x)) : e.habit === 'comer' ? !!ev('comer')?.detail?.honestidad : e.habit === 'gastos' ? !!revisada(d.events, date) : !!ev(e.habit)
    return [{ habit: e.habit, half: e.half, time: e.time, hecho }]
  })
  const c = read<{ next?: string; hora?: string; pregunta?: string }>('card', 'terapia')
  if (d.habits.terapia.status === 'activa' && c?.next && (c.next === date || c.next === addDays(date, 1)))
    out.push({ habit: 'terapia', half: undefined, time: c.next === date ? c.hora || '18:00' : '19:00', hecho: c.next === date ? !!ev('terapia') : !!c.pregunta })
  return out
}

export function useFila(d: AppData, date: string, now: string) {
  const [prefs] = usePrefs()
  useRows('card')
  const luego = Object.fromEntries(useRows<{ hasta: string }>('luego').filter((r) => r.id.endsWith(date)).map((r) => [r.id.split(':')[0], r.data.hasta]))
  const saltos = useSaltos().filter((s) => s.date === date).map((s) => s.habit)
  return fila(d, date, today(), now, pendientes(d, date), { luego, saltos, botella: prefs.bottle })
}
/** La hora, viva: la fila se reacomoda sola. */
export function useHora() {
  const [h, set] = useState(() => hhmm(new Date()))
  useEffect(() => {
    const f = () => set(hhmm(new Date()))
    const i = setInterval(f, 20_000)
    document.addEventListener('visibilitychange', f)
    return () => {
      clearInterval(i)
      document.removeEventListener('visibilitychange', f)
    }
  }, [])
  return h
}

// ── Lo que se hace en cada hábito, sin salir de aquí ──
type C = { t: Turno; d: AppData; date: string; chica: boolean }
const Fuerte = ({ children, onClick, play }: { children: ReactNode; onClick: () => void; play?: boolean }) => (
  <button type="button" onClick={onClick} className="h-big flex !min-h-[58px] items-center justify-center gap-2 !rounded-[18px] text-[18px]">
    {play && (
      <svg viewBox="0 0 12 12" className="size-3.5" aria-hidden="true">
        <path d="M2 1l9 5-9 5z" fill="currentColor" />
      </svg>
    )}
    {children}
  </button>
)
const Suave = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="h-quiet !min-h-[50px] !rounded-[16px] px-2 leading-tight">
    {children}
  </button>
)

function useHacer({ t, d, date }: C) {
  const nav = useNavigate()
  const id = t.habit
  const ev = d.events.find((e) => e.habit === id && e.date === date)
  const hecho = (fn: () => void, text = `${d.habits[id].name}: registrado`) => {
    const undo = conDeshacer([['event', boolId(id, date)], ['salto', `${id}:${date}`]], () => {
      fn()
      setSalto(id, date, null)
    })
    kiara.look()
    toast(text, undo)
  }
  return {
    ev,
    hecho,
    nota: (detail: Record<string, unknown>, text?: string) => hecho(() => patchDay(id, date, detail), text),
    corre: (key: string, dur: number) => {
      arranca(key, dur)
      nav(`/habitos/${id}`)
    },
    abre: () => nav(`/habitos/${id}${date === today() ? '' : `?d=${date}`}`),
  }
}

function Gym(p: C) {
  const { hecho, corre } = useHacer(p)
  const g = useTimer('gym')
  const [foco] = turnos(p.d.events, p.date)[0]
  if (g.on)
    return (
      <>
        <p className="mb-2 text-center">
          <span className="font-display text-[30px] leading-none">{reloj(g.passed)}</span>
          <span className="block text-[15px] text-ink2">Al terminar, ¿cómo sentiste la técnica?</span>
        </p>
        <div className="grid grid-cols-3 gap-2">
          {TECNICA.map((x) => (
            <button
              key={x}
              className="h-pick !min-h-14 !rounded-[16px] !px-1"
              onClick={() => {
                hecho(() => patchDay('ejercicio', p.date, { foco: [foco], tecnica: x, minutos: Math.max(1, Math.round(g.passed / 60)) }, 1), `${foco}: sesión registrada`)
                g.stop()
              }}
            >
              {x}
            </button>
          ))}
        </div>
      </>
    )
  const camina = () => corre('caminata', 900)
  return p.chica ? (
    <>
      <Fuerte play onClick={camina}>Caminar 15 min</Fuerte>
      <Suave onClick={() => g.start(0)}>Mejor sí voy al gym</Suave>
    </>
  ) : (
    <>
      <Fuerte onClick={() => g.start(0)}>Ya llegué. Toca {foco.toLowerCase()}</Fuerte>
      <Suave onClick={camina}>En chico: caminar 15 min</Suave>
    </>
  )
}
function Frase(p: C) {
  const { hecho } = useHacer(p)
  const notes = useRows<Note>('note').map((n) => n.data).filter((n) => n.habit === 'frances')
  const m = mazo([...notes.filter((n) => n.tag === 'frase').map((n) => [n.text, n.extra ?? ''] as [string, string]), ...FRASES], notes.filter((n) => n.tag === 'dicha').map((n) => ({ text: n.text, date: n.date, casi: n.extra === 'casi' })), p.date)[0]
  const [ver, setVer] = useState(false)
  const [fr, es] = m.f
  const di_ = (casi: boolean) => {
    let n = ''
    hecho(() => {
      n = addNote({ habit: 'frances', tag: 'dicha', text: fr, date: p.date, ...(casi ? { extra: 'casi' } : {}) })
      patchDay('frances', p.date, { voz: 1 })
    }, casi ? 'Vuelve mañana' : 'Frase dicha')
    void n
  }
  return (
    <>
      <button onClick={() => setVer(true)} className="claro w-full rounded-[18px] px-4 py-4 text-center">
        <span className="block font-display text-[21px] leading-snug" lang={ver ? 'fr' : 'es'}>{ver ? fr : es || fr}</span>
        <span className="mt-1 block text-[14px] text-mute">{ver ? 'Dila en voz alta' : m.toca ? 'Esta ya la dijiste. ¿Te acuerdas?' : '¿Cómo lo dirías?'}</span>
      </button>
      {ver ? (
        <div className="grid grid-cols-[1fr_1fr_1.4fr] gap-2">
          <Suave onClick={() => di(fr)}>Oírla</Suave>
          <Suave onClick={() => di_(true)}>Casi</Suave>
          <Fuerte onClick={() => di_(false)}>Me salió</Fuerte>
        </div>
      ) : (
        <Fuerte onClick={() => setVer(true)}>Ver la frase</Fuerte>
      )}
    </>
  )
}
function Papelito(p: C) {
  const { hecho } = useHacer(p)
  const [v, setV] = useState('')
  const pista = PISTAS[Math.floor(Date.parse(p.date) / 864e5) % PISTAS.length]
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!v.trim()) return
        const n = addNote({ habit: 'gracias', tag: 'papelito', text: v.trim(), date: p.date })
        const undo = conDeshacer([['event', boolId('gracias', p.date)]], () => patchDay('gracias', p.date, { cuantas: papelitos(p.date) }))
        setSalto('gracias', p.date, null)
        kiara.look()
        toast('Un papelito al frasco', () => {
          undo()
          dropNote(n)
        })
        void hecho
      }}
    >
      <input value={v} onChange={(e) => setV(e.target.value)} aria-label="Agradecimiento" placeholder={`${pista}…`} className="field h-[52px]" />
      <button type="submit" disabled={!v.trim()} className="h-big !min-h-[54px] !rounded-[18px] disabled:opacity-45">
        Al frasco
      </button>
    </form>
  )
}
function Rutina(p: C) {
  const { ev, hecho } = useHacer(p)
  const k = p.t.half ?? 'am'
  const pasos = { ...SKIN, ...read<typeof SKIN>('card', 'skincare') }[k]
  const got = skinDone(ev, k, pasos)
  const sig = pasos.find((x) => !got.includes(x))
  return (
    <>
      <div className="flex flex-wrap justify-center gap-2">
        {pasos.map((x) => (
          <button key={x} aria-pressed={got.includes(x)} className="h-pick" onClick={() => setSkin(p.date, k, got.includes(x) ? got.filter((y) => y !== x) : [...got, x])}>
            {x}
          </button>
        ))}
      </div>
      <Fuerte onClick={() => hecho(() => setSkin(p.date, k, pasos), k === 'am' ? 'Rutina de mañana lista' : 'Rutina de noche lista')}>Ya hice {got.length && sig ? 'lo que faltaba' : 'toda la rutina'}</Fuerte>
    </>
  )
}
function Plato(p: C) {
  const { ev } = useHacer(p)
  const [fui, setFui] = useState(false)
  if (ev && !ev.detail?.honestidad)
    return (
      <>
        <p className="text-center">¿Qué tan honesto fue tu registro?</p>
        <div className="grid grid-cols-3 gap-2">
          {([['total', 'Total'], ['masomenos', 'Más o menos'], ['salte', 'Me salté cosas']] as const).map(([v, l]) => (
            <button key={v} className="h-pick !min-h-14 !rounded-[16px] !px-1 leading-tight" onClick={() => (patchDay('comer', p.date, { honestidad: v }), kiara.look())}>
              {l}
            </button>
          ))}
        </div>
      </>
    )
  return (
    <>
      <a href="https://www.myfitnesspal.com/food/diary" target="_blank" rel="noreferrer" onClick={() => setFui(true)} className={`${fui ? 'h-quiet' : 'h-big'} flex !min-h-[54px] items-center justify-center !rounded-[18px]`}>
        Abrir MyFitnessPal
      </a>
      <p className="text-center text-[15px] text-ink2">{fui ? '¿Ya quedó? ¿Cómo cerró?' : 'Y al volver, ciérralo'}</p>
      <div className="grid grid-cols-2 gap-2">
        <Suave onClick={() => patchDay('comer', p.date, { honestidad: null }, 'en_rango')}>Dentro de mi rango</Suave>
        <Suave onClick={() => patchDay('comer', p.date, { honestidad: null }, 'fuera')}>Fuera de mi rango</Suave>
      </div>
    </>
  )
}
function Trago(p: C) {
  const [prefs] = usePrefs()
  const total = Math.ceil(3500 / prefs.bottle)
  const n = Math.min(total, Math.floor(ml(p.d.events, p.date) / prefs.bottle))
  const add = (x: number) => {
    const e = addTake(x, p.date, 'Ahora')
    kiara.look()
    toast(`Agua +${x} ml`, () => removeEvent(e))
  }
  return (
    <>
      <div className="flex justify-center gap-2" role="img" aria-label={`${n} de ${total} botellas`}>
        {[...Array(Math.min(total, 10))].map((_, i) => (
          <svg key={i} viewBox="0 0 24 30" className="w-7" aria-hidden="true">
            <path d="M12 2s9 10 9 17a9 9 0 0 1-18 0c0-7 9-17 9-17z" fill={i < n ? 'var(--h-fill)' : 'var(--card)'} stroke="var(--h-ink)" strokeWidth="1.8" style={{ transition: 'fill .5s' }} />
          </svg>
        ))}
      </div>
      <Fuerte onClick={() => add(p.chica ? 250 : prefs.bottle)}>{p.chica ? 'Un vaso' : 'Me acabé una botella'}</Fuerte>
      <Suave onClick={() => add(p.chica ? prefs.bottle : 250)}>{p.chica ? 'Una botella completa' : 'Solo un vaso'}</Suave>
    </>
  )
}
function Cielo(p: C) {
  const { nota } = useHacer(p)
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {CIELO.map(([x, sky]) => (
        <button key={x} className="h-pick !min-h-[76px] !rounded-[16px] !px-0.5 text-[14px] leading-tight" onClick={() => nota({ como: x }, `Diario: ${x.toLowerCase()}`)}>
          {sky}
          {x}
        </button>
      ))}
    </div>
  )
}
function Simple(p: C) {
  const { hecho, nota, corre, abre } = useHacer(p)
  const c = p.chica
  switch (p.t.habit) {
    case 'meditar': {
      const m = c ? 1 : (read<{ min?: number }>('card', 'meditar')?.min ?? 3)
      return (
        <>
          <Fuerte play onClick={() => corre('respirar', m * 60)}>{m === 1 ? 'Respirar 1 minuto' : `Respirar ${m} minutos`}</Fuerte>
          <div className="grid grid-cols-2 gap-2">
            {m > 1 ? <Suave onClick={() => corre('respirar', 60)}>En chico: 1 min</Suave> : <Suave onClick={() => corre('respirar', 180)}>Mejor 3 min</Suave>}
            <Suave onClick={() => nota({ via: 'Headspace' }, 'Meditar: registrado')}>Ya medité</Suave>
          </div>
        </>
      )
    }
    case 'camila':
      return (
        <>
          <Fuerte onClick={() => (c ? nota({ gestos: ['escuchar'] }) : corre('con-ella', 1200))}>{c ? 'La escuché' : 'Voy a escucharla sin el cel'}</Fuerte>
          <Suave onClick={() => (c ? corre('con-ella', 1200) : nota({ gestos: ['escuchar'] }))}>{c ? 'Voy a escucharla ahorita' : 'Ya la escuché'}</Suave>
        </>
      )
    case 'decision':
      return (
        <div className="grid grid-cols-2 gap-2">
          <Suave onClick={() => hecho(() => setDay('decision', p.date, 'mantuve', 'Ahora'), 'Día cerrado')}>Mantuve</Suave>
          <Suave onClick={() => hecho(() => setDay('decision', p.date, 'episodio', 'Ahora'), 'Día cerrado')}>Hubo episodio</Suave>
        </div>
      )
    case 'libros': {
      const una = () => {
        const r = avanzaLibro(p.date, (read<{ page?: number }>('card', 'libros')?.page ?? 200) + 1)
        setSalto('libros', p.date, null)
        kiara.look()
        toast(`Vas en la ${r.page}`, r.undo)
      }
      return (
        <>
          <Fuerte play={!c} onClick={() => (c ? una() : corre('leer', 0))}>{c ? 'Leí una página' : 'Empezar a leer'}</Fuerte>
          <Suave onClick={() => (c ? corre('leer', 300) : una())}>{c ? 'Me animo a 5 min' : 'En chico: leí una página'}</Suave>
        </>
      )
    }
    case 'ukelele': {
      const uno = () => {
        const t = (audio()?.currentTime ?? 0) + 0.02
        ;[392, 261.63, 329.63, 523.25].forEach((f, i) => tono(f, t + i * 0.045, 1.6, 0.16))
        nota({ chica: true }, 'Un acorde, y cuenta')
      }
      return (
        <>
          <Fuerte play={!c} onClick={() => (c ? uno() : corre('ukelele', 0))}>{c ? 'Toqué un acorde' : 'Practicar'}</Fuerte>
          <Suave onClick={() => (c ? corre('ukelele', 0) : uno())}>{c ? 'Me pico y practico' : 'En chico: toqué un acorde'}</Suave>
        </>
      )
    }
    case 'gastos':
      return <Revisar d={p.d} date={p.date} chica={c} hecho={hecho} />
    case 'terapia':
      return <Fuerte onClick={abre}>{read<{ next?: string }>('card', 'terapia')?.next === p.date ? 'Mi sesión de hoy' : 'Escribir mi pregunta'}</Fuerte>
    default:
      return <Fuerte onClick={() => nota({})}>Hecho</Fuerte>
  }
}
const CUERPO: Record<string, (p: C) => ReactNode> = { ejercicio: Gym, frances: Frase, gracias: Papelito, skincare: Rutina, comer: Plato, agua: Trago, diario: Cielo }

// ── Celebrar: corto, con lo que ganaste ──
function Fiesta({ id, d, vuelve, onNext, fin }: { id: string; d: AppData; vuelve: number; onNext: () => void; fin?: boolean }) {
  const t = today()
  const n = dias(d, id, t)
  const lv = nivel(n)
  const nx = siguiente(n)
  const a = arraigo(d, id, t)
  return (
    <div className="hab carta relative overflow-hidden rounded-[28px] px-5 py-7 text-center" style={color(d.habits[id].color)} role="status">
      {[...Array(24)].map((_, i) => (
        <i key={i} aria-hidden="true" className="petalo" style={{ ['--a' as string]: `${i * 15 + (i % 3) * 7}deg`, ['--r' as string]: `${110 + ((i * 37) % 90)}px`, background: ['#ffc53d', '#ffffff', '#7be0d6', '#ff8fa8'][i % 4] }} />
      ))}
      <div className="salta claro mx-auto grid size-[124px] place-items-center rounded-full p-5">
        <Objeto id={id} nivel={Math.max(1, lv)} className="w-full" />
      </div>
      <p className="mt-3 font-display text-[32px] leading-none">{SIN_PRESION.includes(id) ? 'Día cerrado' : vuelve ? 'Volviste' : 'Hecho'}</p>
      <p className="mt-1 text-ink2">
        {vuelve ? 'Volver vale doble. ' : ''}
        {nx ? `${OBJETOS[id].name}: ${nx - n === 1 ? 'falta un día' : `faltan ${nx - n} días`} para ${NOMBRE_NIVEL[lv + 1].toLowerCase()}` : `${OBJETOS[id].name}, nivel máximo`}
      </p>
      {!SIN_PRESION.includes(id) && nx && (
        <div className="mx-auto mt-3 h-2.5 max-w-60 overflow-hidden rounded-full bg-black/20" title={ETAPA(a.v)}>
          <i className="crece block h-full rounded-full bg-sol" style={{ width: `${(n / nx) * 100}%` }} />
        </div>
      )}
      <button onClick={onNext} className="h-big mt-5">
        {fin ? 'Listo' : 'Lo que sigue'}
      </button>
    </div>
  )
}

const LUEGOS: [string, string][] = [['14:45', 'Al terminar de comer'], ['18:30', 'Al salir del trabajo'], ['20:15', 'Al llegar a casa'], ['21:30', 'Después de cenar']]
const mas30 = (now: string) => hhmm(new Date(2026, 0, 1, Number(now.slice(0, 2)), Number(now.slice(3)) + 30))

export function Ahora({ d, date, titulo = 'Ahora', solo, onFin }: { d: AppData; date: string; titulo?: string; solo?: Turno; onFin?: () => void }) {
  const now = useHora()
  const f = useFila(d, date, now)
  const planes = usePlanes()
  const notes = useRows<Note>('note').map((n) => n.data)
  useRows('modo')
  const dificil = esDificil(d, date)
  const [pos, setPos] = useState(0)
  const [abre, setAbre] = useState<'luego' | 'no' | null>(null)
  const [rescate, setRescate] = useState<{ t: Turno; por: Motivo }>()
  const [fiesta, setFiesta] = useState<{ id: string; vuelve: number }>()
  const [dx, setDx] = useState(0)
  const momento = useMomento(d, date, now)
  const [aparte, setAparte] = useState('')
  const drag = useRef<{ x: number; y: number; on: boolean } | null>(null)
  const nTurnos = solo ? 1 : f.turnos.length
  const t = rescate?.t ?? solo ?? f.turnos[Math.min(pos, nTurnos - 1)]

  // Si algo quedó hecho desde aquí, se celebra un momento antes de pasar al siguiente
  const listos = pendientes(d, date).filter((p) => p.hecho).map((p) => p.habit + (p.half ?? ''))
  const litros = ml(d.events, date)
  const clave = `${date}|${listos.join()}|${litros}`
  const antes = useRef({ date, listos, litros, vuelve: {} as Record<string, number> })
  useEffect(() => {
    const a = antes.current
    if (a.date === date) {
      const nuevo = listos.find((x) => !a.listos.includes(x)) ?? (litros >= 3500 && a.litros < 3500 ? 'agua' : undefined)
      if (nuevo) {
        const id = nuevo.replace(/(am|pm)$/, '')
        setFiesta({ id, vuelve: a.vuelve[id] ?? 0 })
        setPos(0)
        setAbre(null)
        setRescate(undefined)
      }
    }
    antes.current = { date, listos, litros, vuelve: Object.fromEntries([...f.turnos, ...(solo ? [solo] : [])].map((x) => [x.habit, x.vuelve])) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])
  useEffect(() => {
    if (!fiesta) return
    logro(SIN_PRESION.includes(fiesta.id))
    const x = setTimeout(() => (setFiesta(undefined), onFin?.()), 3600)
    return () => clearTimeout(x)
  }, [fiesta])

  const mueve = (k: number) => {
    setAbre(null)
    setRescate(undefined)
    setPos((p) => (Math.min(p, nTurnos - 1) + k + nTurnos) % nTurnos)
  }
  const cab = solo ? null : (
    <div className="mb-3 flex items-center gap-3">
      <div className="h-[18px] flex-1 overflow-hidden rounded-full bg-line" role="img" aria-label={`${f.hechos} de ${f.total} listos`}>
        <i className="relative block h-full min-w-[18px] rounded-full bg-sol transition-[width] duration-700" style={{ width: `${f.total ? (f.hechos / f.total) * 100 : 0}%` }}>
          <i className="absolute inset-x-2 top-1 h-1 rounded-full bg-white/50" />
        </i>
      </div>
      <b className="text-[16px] text-ink2">
        {f.hechos}/{f.total}
      </b>
      <button aria-pressed={dificil} onClick={() => setDificil(date, !dificil)} className={`tab min-h-11 px-3 text-[15px] ${dificil ? '!border-sol bg-sol text-[#2c3a4b]' : 'bg-card text-ink2'}`}>
        {dificil ? 'Todo en chico' : 'Día difícil'}
      </button>
    </div>
  )
  if (fiesta)
    return (
      <section aria-label={titulo}>
        {cab}
        <Fiesta {...fiesta} d={d} fin={!!solo} onNext={() => (setFiesta(undefined), onFin?.())} />
      </section>
    )
  // Lo que elegiste para hoy va primero; no entra en la cuenta del día
  if (momento && !solo && !rescate && aparte !== momento.x.id)
    return (
      <section aria-label={titulo}>
        {cab}
        <Momento key={momento.x.id} {...momento} d={d} date={date} now={now} chica={dificil} />
        {!!f.turnos.length && (
          <button className="mx-auto mt-1 block min-h-12 px-4 text-[15px] text-ink2 underline underline-offset-4" onClick={() => setAparte(momento.x.id)}>
            Ver lo demás de hoy
          </button>
        )}
      </section>
    )
  if (!t)
    return (
      <section aria-label={titulo}>
        {cab}
        <div className="st sheet !rounded-[28px] px-5 py-8 text-center">
          <p className="font-display text-[25px] leading-tight">{f.hechos ? 'Por hoy, ya' : 'Nada te está esperando'}</p>
          <p className="mt-1 text-ink2">{f.hechos ? 'Lo que tocaba quedó o lo soltaste. Descansa' : 'Mañana la fila empieza de nuevo'}</p>
          <Link to="/habitos" className="mt-3 inline-flex min-h-11 items-center text-accent underline underline-offset-4">
            Hacer algo por gusto
          </Link>
        </div>
      </section>
    )

  const id = t.habit
  const h = d.habits[id]
  const m = METODO[id]
  const plan = planes[id] ?? {}
  const s = vivo(d, id, date, notes)
  const chica = dificil || !!rescate || (plan.chicaHasta ?? '') >= date
  const cue = id === 'agua' ? TRAGOS[Math.min(4, Math.max(0, Math.floor((Number(now.slice(0, 2)) - 7) / 3)))] : t.half === 'pm' ? 'Al lavarme los dientes' : date === today() && t.ya && min(now) - min(t.time) > 105 ? 'Todavía cabe' : !solo && !t.half && id !== 'terapia' && t.time !== scheduleOn(d.schedules, id, date)?.time ? 'Como quedamos' : cueDe(d, id, plan, date)
  const paso = id === 'skincare' && t.half === 'pm' ? 'Quítate el día de la cara' : id === 'terapia' && read<{ next?: string }>('card', 'terapia')?.next === date ? 'Llega con tu pregunta' : plan.paso || m.paso
  const Cuerpo = CUERPO[id] ?? Simple
  const opciones: [string, string][] = [[mas30(now), 'En 30 min'], ...LUEGOS.filter(([x]) => x > mas30(now)).slice(0, 2)].filter(([x]) => x > now) as [string, string][]
  return (
    <section aria-label={titulo}>
      {cab}
      <div className="relative">
        {/* La que sigue asoma detrás */}
        {!solo && f.turnos[(Math.min(pos, nTurnos - 1) + 1) % nTurnos] && nTurnos > 1 && !rescate && (
          <i aria-hidden="true" className="hab absolute inset-x-4 -bottom-3 h-16 rounded-[26px] bg-[var(--h-edge)]" style={color(d.habits[f.turnos[(Math.min(pos, nTurnos - 1) + 1) % nTurnos].habit].color)} />
        )}
        <div
          key={id + (t.half ?? '') + (rescate ? 'r' : '')}
          className="hab carta relative rounded-[28px] p-4 pb-2"
          style={{ ...color(h.color), touchAction: 'pan-y', transform: dx ? `translateX(${dx}px) rotate(${dx / 40}deg)` : undefined, transition: dx ? 'none' : 'transform .32s var(--ease)' }}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (nTurnos > 1 && !rescate && !(e.target as HTMLElement).closest('input')) drag.current = { x: e.clientX, y: e.clientY, on: false }
          }}
          onPointerMove={(e) => {
            const g = drag.current
            if (!g) return
            const x = e.clientX - g.x
            if (!g.on && Math.abs(x) > 12 && Math.abs(x) > Math.abs(e.clientY - g.y) * 1.4) {
              g.on = true
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            if (g.on) setDx(x)
          }}
          onPointerUp={() => {
            if (drag.current?.on && Math.abs(dx) > 70) mueve(dx < 0 ? 1 : -1)
            setTimeout(() => (drag.current = null))
            setDx(0)
          }}
          onPointerCancel={() => {
            drag.current = null
            setDx(0)
          }}
          onClickCapture={(e) => {
            if (drag.current?.on) {
              e.preventDefault()
              e.stopPropagation()
            }
          }}
        >
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1 pt-1">
              <p className="text-[16px] font-medium opacity-95">
                {h.name}
                {!t.ya && <span className="opacity-85"> a las {t.time}</span>}
              </p>
              <p className="mt-0.5 font-display text-[25px] leading-[1.08]">
                {rescate ? (
                  <>¿Y si solo {minus(h.min && id === 'ejercicio' ? h.min : m.chica)}?</>
                ) : (
                  <>
                    {cue && <span className="text-[#ffedb0]">{cue}: </span>}
                    {cue ? minus(chica && !['agua', 'decision'].includes(id) ? m.chica : paso) : paso}
                  </>
                )}
              </p>
              {!!t.vuelve && !rescate && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sol px-3 py-1 text-[14px] font-medium text-[#2c3a4b]">
                  <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                    <path d="M3 8a5 5 0 1 1 1.6 3.7M3 13V9.5h3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Volver vale doble
                </p>
              )}
              {plan.antojo && !rescate && !chica && <p className="mt-1.5 text-[15px] text-ink2">Con: {minus(plan.antojo)}</p>}
            </div>
            <Link to={`/habitos/${id}`} aria-label={`Abrir ${h.name}`} className="claro grid size-[96px] shrink-0 place-items-center overflow-hidden rounded-full p-3">
              {['ejercicio', 'decision', 'skincare', 'frances'].includes(id) ? <Objeto id={id} nivel={1} className="h-[68px]" /> : <Vivo id={id} x={s.x} className="h-[68px] w-full" />}
            </Link>
          </div>
          {!abre && (
            <div className="mt-4 space-y-2">
              <Cuerpo t={t} d={d} date={date} chica={chica} />
            </div>
          )}
          {rescate ? (
            <button className="mt-1 min-h-12 w-full text-ink2 underline underline-offset-4" onClick={() => setRescate(undefined)}>
              Hoy lo dejo
            </button>
          ) : abre === 'luego' ? (
            <div className="st mt-3 pb-2">
              <p className="mb-2 text-center text-[15px]">¿Cuándo sí?</p>
              <div className="flex flex-wrap justify-center gap-2">
                {opciones.map(([x, l]) => (
                  <button
                    key={x}
                    className="h-pick"
                    onClick={() => {
                      setLuego(id, date, x)
                      setAbre(null)
                      setPos(0)
                      toast(`${h.name}: ${l.toLowerCase()}`, () => setLuego(id, date, ''))
                    }}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <button className="mx-auto mt-1 block min-h-12 px-4 underline underline-offset-4" onClick={() => setAbre(null)}>
                Mejor ahorita
              </button>
            </div>
          ) : abre === 'no' ? (
            <div className="st mt-3 pb-2">
              <p className="mb-2 text-center text-[15px]">¿Qué pasó? Con eso ajustamos el plan</p>
              <div className="flex flex-wrap justify-center gap-2">
                {(Object.keys(MOTIVOS) as Motivo[]).map((x) => (
                  <button
                    key={x}
                    className="h-pick"
                    onClick={() => {
                      setSalto(id, date, x)
                      setAbre(null)
                      if (x !== 'noaplica') setRescate({ t, por: x })
                      else toast(`${h.name}: hoy no tocaba`, () => setSalto(id, date, null))
                    }}
                  >
                    {MOTIVOS[x]}
                  </button>
                ))}
              </div>
              <button className="mx-auto mt-1 block min-h-12 px-4 underline underline-offset-4" onClick={() => setAbre(null)}>
                Siempre sí
              </button>
            </div>
          ) : (
            <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-center">
              <button className="min-h-12 text-left text-[15px] text-ink2" onClick={() => setAbre('luego')}>
                <span className="px-1 underline underline-offset-4">Luego</span>
              </button>
              {nTurnos > 1 ? (
                <button className="flex min-h-12 items-center gap-1.5 px-3" aria-label={`Ver otra. Vas en la ${Math.min(pos, nTurnos - 1) + 1} de ${nTurnos}`} onClick={() => mueve(1)}>
                  {f.turnos.slice(0, 8).map((x, i) => (
                    <i key={i} className="h-2 rounded-full transition-[width]" style={{ width: i === Math.min(pos, nTurnos - 1) ? 20 : 8, background: '#fff', opacity: i === Math.min(pos, nTurnos - 1) ? 1 : x.ya ? 0.6 : 0.35 }} />
                  ))}
                </button>
              ) : (
                <span />
              )}
              {['decision', 'agua'].includes(id) ? (
                <span />
              ) : (
                <button className="min-h-12 text-right text-[15px] text-ink2" onClick={() => (SIN_PRESION.includes(id) ? (setSalto(id, date, 'noaplica'), toast(`${h.name}: hoy no`, () => setSalto(id, date, null))) : setAbre('no'))}>
                  <span className="px-1 underline underline-offset-4">Hoy no</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/** Un hábito sin momento depende de acordarse. Se le pone uno con un toque. */
export function SinMomento({ d }: { d: AppData }) {
  const planes = usePlanes()
  const t = today()
  const id = ['libros', 'diario', 'ukelele', 'frances'].find((x) => d.habits[x].status === 'activa' && !scheduleOn(d.schedules, x, t)?.time && !planes[x]?.ok)
  if (!id) return null
  const h = d.habits[id]
  return (
    <section className="hab sheet p-4" style={color(h.color)}>
      <h2 className="font-display text-[19px] leading-snug">{h.name} depende de que te acuerdes</h2>
      <p className="mt-1 text-[15px] text-ink2">Pégalo a algo que ya haces todos los días. ¿Después de qué?</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {METODO[id].cues.map(([c, x]) => (
          <button
            key={c}
            className="h-pick"
            onClick={() => {
              setMomento(d, id, { time: x })
              savePlan(id, { cue: c, ok: true })
              toast(`${h.name}: ${minus(c)}`)
            }}
          >
            {c}
          </button>
        ))}
        <button className="min-h-11 px-2 text-[15px] text-mute underline underline-offset-4" onClick={() => savePlan(id, { ok: true })}>
          Así déjalo
        </button>
      </div>
    </section>
  )
}

/** Lo que conviene dejar listo hoy, según lo que toca mañana. */
export function ParaManana(d: AppData, rows: { id: string; data: { done: string[] } }[]) {
  const t = today()
  const man = addDays(t, 1)
  const list = Object.keys(METODO).filter((id) => {
    if (!METODO[id].noche || d.habits[id].status !== 'activa') return false
    const s = scheduleOn(d.schedules, id, man)
    return id === 'agua' || (!!s && s.days.includes(dow(man)))
  })
  return { list, done: rows.find((r) => r.id === t)?.data.done ?? [] }
}
