// Meditar, Mi decisión, Diario, Agradecimientos y Terapia.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { addNote, dropNote, editNote, patchDay, setDay, today, updateHabit, type Note } from '../data'
import { addDays, range } from '../domain'
import { status, windowOf } from '../metrics'
import { put, read } from '../store'
import { kiara } from '../Kiara'
import { toast } from '../toast'
import { Add, Big, Out, Panel, Pick, Quitar, Txt, fecha, pickOne, reloj, useCard, useNotes, useTimer, type P } from './comun'

// ───────── Meditar: una forma que respira contigo ─────────
type Fase = readonly [label: string, secs: number, scale: number]
const RITMOS: Record<string, { name: string; fases: readonly Fase[] }> = {
  calma: { name: 'Calma 4-6', fases: [['Inhala', 4, 1], ['Exhala', 6, 0.55]] },
  caja: { name: 'Caja 4-4-4-4', fases: [['Inhala', 4, 1], ['Sostén', 4, 1], ['Exhala', 4, 0.55], ['Espera', 4, 0.55]] },
}
export function Orbe({ scale = 0.7, secs = 0.8, size = 220, children }: { scale?: number; secs?: number; size?: number; children?: React.ReactNode }) {
  return (
    <div className="relative mx-auto grid place-items-center" style={{ width: size, height: size }}>
      {[1, 0.8, 0.6].map((k, i) => (
        <i key={k} aria-hidden="true" className="absolute rounded-full bg-[var(--h-fill)]" style={{ width: size * k, height: size * k, opacity: 0.16 + i * 0.2, transform: `scale(${scale})`, transition: `transform ${secs}s cubic-bezier(.45,.05,.55,.95) ${i * 60}ms` }} />
      ))}
      <div className="relative text-center">{children}</div>
    </div>
  )
}
export function Meditar({ d, date, isToday, ev, set }: P) {
  const [c, setC] = useCard('meditar', { ritmo: 'calma', min: 3, intencion: '' })
  const t = useTimer('respirar', (dur) => set(1, { minutos: dur / 60, intencion: c.intencion }))
  const r = RITMOS[c.ritmo] ?? RITMOS.calma
  const total = r.fases.reduce((a, f) => a + f[1], 0)
  let x = t.passed % total
  let f = r.fases[0]
  for (const p of r.fases) {
    f = p
    if (x < p[1]) break
    x -= p[1]
  }
  const pausas = useNotes('meditar', 'pausa')
  const mes = pausas.filter((n) => n.data.date > addDays(today(), -30))
  const mins = d.events.filter((e) => e.habit === 'meditar' && e.date > addDays(today(), -30)).reduce((a, e) => a + Number(e.detail?.minutos ?? 0), 0)
  return {
    hero: (
      <>
        <Orbe size={t.on ? 230 : 150} scale={t.on ? f[2] : 0.86} secs={t.on ? f[1] : 0.8}>
          {t.on ? (
            <>
              <p className="font-display text-[24px] text-white">{f[0]}</p>
              <p className="text-white">{Math.max(1, Math.ceil(f[1] - x))}</p>
            </>
          ) : (
            <p className="font-display text-[22px] text-white">{ev ? 'Hecho' : `${c.min} min`}</p>
          )}
        </Orbe>
        {t.on ? (
          <>
            <p className="text-center text-ink2">{c.intencion || 'Solo respira'}</p>
            <p className="mt-1 text-center text-[14px] text-mute">Quedan {reloj(t.left)}</p>
            <Big quiet className="mt-4" onClick={t.stop}>
              Parar
            </Big>
          </>
        ) : (
          <>
            <div className="mt-2 mb-4 space-y-2">
              {isToday && <Big onClick={() => t.start(c.min * 60)}>{ev ? 'Respirar otra vez' : 'Respirar aquí'}</Big>}
              <div className="grid grid-cols-2 gap-2">
                <Out href="https://my.headspace.com/">Abrir Headspace</Out>
                <Big quiet onClick={() => set(ev ? null : 1, { via: 'Headspace', intencion: c.intencion })}>
                  {ev ? 'Deshacer' : 'Ya medité'}
                </Big>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {[1, 3, 5, 10].map((m) => (
                <Pick key={m} on={c.min === m} onClick={() => setC({ min: m })}>
                  <span className="-mx-2 whitespace-nowrap">{m} min</span>
                </Pick>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {Object.entries(RITMOS).map(([k, v]) => (
                <Pick key={k} on={c.ritmo === k} onClick={() => setC({ ritmo: k })}>
                  {v.name}
                </Pick>
              ))}
            </div>
            <div className="mt-3">
              <Txt label="Intención de hoy" value={c.intencion} placeholder="Escuchar antes de contestar" onSave={(v) => setC({ intencion: v })} />
            </div>
          </>
        )}
      </>
    ),
    more: (
      <Panel title="¿Hice la pausa?" side={mes.length ? `${mes.length} este mes` : undefined}>
        <p className="text-[15px] text-ink2">Cuando respiraste antes de contestarle a alguien. Para eso meditas</p>
        <Big
          className="mt-3"
          onClick={() => {
            const id = addNote({ habit: 'meditar', tag: 'pausa', text: '' })
            kiara.look()
            toast('Pausa anotada', () => dropNote(id))
          }}
        >
          Sí, hice la pausa
        </Big>
        {!!mes.length && (
          <div className="mt-4 flex flex-wrap gap-1.5" aria-hidden="true">
            {mes.map((n) => (
              <i key={n.id} className="size-3.5 rounded-full bg-[var(--h-fill)]" />
            ))}
          </div>
        )}
        {mins > 0 && <p className="mt-3 text-[14px] text-mute">{mins} minutos respirados aquí en 30 días</p>}
      </Panel>
    ),
  }
}

// ───────── Mi decisión: una ola de diez minutos y un cierre de un toque ─────────
export function Ola({ v = 0, className = '' }: { v?: number; className?: string }) {
  // Curva de la ola: sube, llega arriba y baja
  const y = (x: number) => 92 - 70 * Math.exp(-(((x - 0.42) / 0.2) ** 2))
  const pts = [...Array(61)].map((_, i) => `${(i / 60) * 320} ${y(i / 60).toFixed(1)}`)
  return (
    <svg viewBox="0 0 320 110" className={className} aria-hidden="true">
      <path d={`M0 110 L${pts.join(' L')} L320 110Z`} fill="var(--h-line)" />
      <path d={`M${pts.join(' L')}`} fill="none" stroke="var(--h-ink)" strokeWidth="2.5" />
      <circle cx={8 + v * 304} cy={y((8 + v * 304) / 320) - 7} r="8" fill="var(--h-fill)" stroke="var(--card)" strokeWidth="3" />
    </svg>
  )
}
const SIGUE = ['Dormir y ya', 'Sacar el cel del cuarto', 'Hablar con alguien', 'Seguir con mi noche']
export function Decision({ h, d, date, day, ev, set }: P) {
  const olas = useNotes('decision', 'ola').filter((n) => n.data.date > addDays(today(), -30))
  const t = useTimer('ola', () => addNote({ habit: 'decision', tag: 'ola', text: '' }))
  const tdy = today()
  const days = range(addDays(tdy, -29), tdy)
  const w = windowOf(d, 'decision', days, tdy)
  const sigue = ev?.detail?.sigue as string | undefined
  return {
    hero: (
      <>
        <Ola v={t.on ? t.passed / t.dur : 0} className="w-full" />
        {t.on ? (
          <div className="mt-3 text-center">
            <p className="font-display text-[40px] leading-none">{reloj(t.left)}</p>
            <p className="mt-2">{t.passed / t.dur < 0.45 ? 'Va subiendo. No tienes que hacer nada con esto' : 'Ya pasó lo más alto. Va de bajada'}</p>
            <div className="mt-4 rounded-2xl bg-card p-4 text-left">
              <p className="text-[14px] text-mute">Mientras tanto</p>
              <p className="font-display text-[20px]">{h.alt || 'Párate, sal del cuarto y toma agua'}</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Big
                quiet
                onClick={() => {
                  addNote({ habit: 'decision', tag: 'ola', text: '' })
                  t.stop()
                  toast('Ola pasada')
                }}
              >
                Ya pasó
              </Big>
              <Link to="/ayuda" className="h-quiet inline-flex items-center justify-center">
                Pausa guiada
              </Link>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-2 text-center text-[15px] text-ink2">Un impulso sube, llega arriba y baja. Dale diez minutos</p>
            <Big className="mt-3" onClick={() => t.start(600)}>
              Tengo el impulso ahora
            </Big>
            {!!olas.length && <p className="mt-2 text-center text-[14px] text-mute">{olas.length === 1 ? 'Una ola pasada' : `${olas.length} olas pasadas`} en 30 días</p>}
          </>
        )}
      </>
    ),
    more: (
      <>
        <Panel title={`Cierre de ${day}`}>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['mantuve', 'Mantuve'],
                ['episodio', 'Hubo episodio'],
              ] as const
            ).map(([v, l]) => (
              <button key={v} aria-pressed={ev?.value === v} onClick={() => set(ev?.value === v ? null : v)} className="h-pick !min-h-14 !rounded-[14px]">
                {l}
              </button>
            ))}
          </div>
          {ev?.value === 'episodio' && (
            <div className="st mt-4">
              <p className="mb-2">Ya fue. ¿Qué sigue ahorita?</p>
              <div className="flex flex-wrap gap-2">
                {SIGUE.map((x) => (
                  <Pick key={x} on={sigue === x} onClick={() => patchDay('decision', date, { sigue: x })}>
                    {x}
                  </Pick>
                ))}
              </div>
            </div>
          )}
        </Panel>
        <Panel title="Últimos 30 días" side={`${w.cumplidas} mantenidos`}>
          <div className="grid grid-cols-10 gap-1.5">
            {days.map((x) => {
              const s = status(d, 'decision', x, tdy)
              return <i key={x} title={fecha(x)} className="aspect-square rounded-md border border-[var(--h-line)]" style={{ background: s === 'cumplido' ? 'var(--h-mark)' : s === 'parcial' ? 'var(--h-line)' : undefined }} />
            })}
          </div>
          <p className="mt-3 text-[14px] text-mute">Un episodio es un cuadro más tenue. No borra los demás</p>
        </Panel>
        <Panel>
          <Txt label="Mi alternativa cuando llega el impulso" value={h.alt} placeholder="Bañarme, salir a caminar, escribirle a alguien" onSave={(v) => updateHabit('decision', { alt: v })} />
        </Panel>
      </>
    ),
  }
}

// ───────── Diario: dos toques cuentan; escribir es opcional ─────────
const COMO = ['Pesado', 'Raro', 'Normal', 'Bien', 'Muy bien']
/** El cielo del día: de nublado a sol completo. */
export const CIELO = COMO.map(
  (x, i) =>
    [
      x,
      <svg key={x} viewBox="0 0 40 24" className="mx-auto mb-1 w-9" aria-hidden="true">
        <circle cx="20" cy={22 - i * 3.2} r="7" fill={i > 1 ? '#e3b04b' : 'none'} stroke="currentColor" strokeWidth="1.8" />
        {i < 3 && <path d="M6 22h28a5 5 0 0 0-3-9 8 8 0 0 0-15-1 6 6 0 0 0-10 10z" transform={`translate(${i * 5} ${i * 3}) scale(${1 - i * 0.14})`} fill="var(--h-line)" stroke="currentColor" strokeWidth="1.8" />}
      </svg>,
    ] as const,
)
const PILA = ['Baja', 'Media', 'Alta']
const ARRANQUES = ['Lo mejor fue ', 'Me pesó ', 'Hoy vi a ', 'Mañana quiero ']
const PREGUNTAS = [
  '¿Qué momento de hoy volverías a vivir?',
  '¿Qué te dio lata y sigue dando vueltas?',
  '¿Con quién te gustó estar hoy?',
  '¿Qué hiciste hoy que hace un mes te costaba?',
  '¿Qué dejaste para mañana, y por qué?',
  '¿Qué comiste rico y a qué te supo?',
  '¿Qué quisieras haber contestado distinto?',
  '¿Qué aprendiste en el trabajo que podrías explicar en voz alta?',
  '¿Qué te hizo reír?',
  '¿Qué necesita tu cuerpo hoy?',
  '¿Qué decisión chica te salió bien?',
  'Si hoy fuera un platillo, ¿cuál sería?',
]
export function Diario({ date, day, ev }: P) {
  const id = `diario:${date}`
  const n = read<Note>('note', id)
  const all = useNotes('diario', 'hoja')
  const [q, setQ] = useState(n?.extra ?? '')
  const [v, setV] = useState(n?.text ?? '')
  const [open, setOpen] = useState<string>()
  const cur = useRef({ v, q })
  cur.current = { v, q }
  const save = () => {
    const { v, q } = cur.current
    const was = read<Note>('note', id)
    if ((was?.text ?? '') === v && (was?.extra ?? '') === q) return
    if (!v.trim()) {
      if (was) {
        dropNote(id)
        const e = read<{ detail?: { como?: string; pila?: string } }>('event', id)
        if (!e?.detail?.como && !e?.detail?.pila) setDay('diario', date, null, 'Hábitos')
      }
      return
    }
    put('note', id, { ...was, habit: 'diario', tag: 'hoja', date, at: was?.at ?? `${date}T${new Date().toTimeString().slice(0, 8)}`, text: v, extra: q } satisfies Note)
    if (!read('event', id)) setDay('diario', date, 1, 'Hábitos')
  }
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    const t = setTimeout(() => saveRef.current(), 700)
    return () => clearTimeout(t)
  }, [v, q])
  useEffect(() => {
    const f = () => saveRef.current()
    document.addEventListener('visibilitychange', f)
    return () => {
      document.removeEventListener('visibilitychange', f)
      f()
    }
  }, [])
  const past = all.filter((x) => x.id !== id)
  const det = (ev?.detail ?? {}) as { como?: string; pila?: string }
  const tap = (k: 'como' | 'pila', x: string) => {
    const next = { ...det, [k]: det[k] === x ? undefined : x }
    if (!next.como && !next.pila && !v.trim()) return setDay('diario', date, null, 'Hábitos')
    patchDay('diario', date, next)
    if (det[k] !== x) kiara.look()
  }
  const area = useRef<HTMLTextAreaElement>(null)
  const arranca = (x: string) => {
    setV((o) => (o.trim() ? `${o.trimEnd()}\n${x}` : x))
    area.current?.focus()
  }
  return {
    hero: (
      <>
        <p className="mb-2">¿Cómo estuvo {day === 'hoy' ? 'hoy' : `el ${day}`}?</p>
        <div className="grid grid-cols-5 gap-1.5">
          {COMO.map((x, i) => (
            <button key={x} aria-pressed={det.como === x} onClick={() => tap('como', x)} className="h-pick !min-h-[68px] !rounded-[14px] !px-0.5 text-[14px] leading-tight">
              {CIELO[i][1]}
              {x}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-[auto_1fr_1fr_1fr] items-center gap-2">
          <span className="pr-1 text-[15px]">Energía</span>
          {PILA.map((x) => (
            <Pick key={x} on={det.pila === x} onClick={() => tap('pila', x)}>
              {x}
            </Pick>
          ))}
        </div>
        <p className="mt-2 mb-4 text-center text-[14px] text-mute">
          {det.como === 'Pesado' ? (
            <>
              Anotado. Si pesa de más, entra a <Link to="/ayuda" className="text-accent underline underline-offset-4">Ayuda</Link>
            </>
          ) : det.como || det.pila ? (
            'Ya cuenta. Escribir es opcional'
          ) : (
            'Con un toque ya cuenta'
          )}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Pick on={!q} onClick={() => setQ('')}>
            Hoja en blanco
          </Pick>
          <Pick on={!!q} onClick={() => setQ(pickOne(PREGUNTAS, q)!)}>
            <span className="-mx-2.5 text-[15px] whitespace-nowrap">{q ? 'Otra pregunta' : 'Dame una pregunta'}</span>
          </Pick>
        </div>
        <div className="mt-3 overflow-hidden rounded-lg border border-[var(--h-line)] bg-card">
          <p className="px-5 pt-4 text-[14px] text-mute">{fecha(date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          {q && <p className="px-5 pt-1 font-display text-[20px] leading-[32px]">{q}</p>}
          <textarea
            ref={area}
            value={v}
            onChange={(e) => setV(e.target.value)}
            onBlur={save}
            rows={Math.max(5, v.split('\n').length + 3)}
            aria-label={`Diario de ${day}`}
            placeholder="Una línea, o díctala con el micrófono del teclado"
            className="block w-full resize-none border-0 bg-transparent px-5 pt-0 pb-4 text-[18px] leading-[32px] outline-none"
            style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 31px, var(--h-line) 31px 32px)', backgroundAttachment: 'local' }}
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {ARRANQUES.map((x) => (
            <Pick key={x} on={false} onClick={() => arranca(x)}>
              <span className="text-[15px]">{x.trim()}…</span>
            </Pick>
          ))}
        </div>
        <p className="mt-3 text-center text-[14px] text-mute">{n && v === n.text ? 'Guardado' : 'Se guarda solo'}</p>
      </>
    ),
    more: (
      <Panel title="Hojas anteriores" side={past.length || undefined}>
        {past.length ? (
          past.slice(0, 30).map((x) => (
            <button key={x.id} onClick={() => setOpen(open === x.id ? undefined : x.id)} aria-expanded={open === x.id} className="block w-full border-b border-line py-3 text-left last:border-0">
              <span className="text-[14px] text-mute">{fecha(x.data.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              <span className={`block font-display whitespace-pre-wrap ${open === x.id ? '' : 'line-clamp-1'}`}>{x.data.text}</span>
            </button>
          ))
        ) : (
          <p className="text-[15px] text-mute">Aquí se van juntando. Tu diario no se le manda a Claude</p>
        )}
      </Panel>
    ),
  }
}

// ───────── Agradecimientos: un frasco de papelitos ─────────
const TONOS = ['var(--h-fill)', 'var(--rose)', 'var(--h-line)', '#8fae9b', 'var(--card)']
export function Frasco({ n, className = '' }: { n: number; className?: string }) {
  const k = Math.min(n, 42)
  return (
    <svg viewBox="0 0 160 190" className={className} role="img" aria-label={`${n} papelitos en el frasco`}>
      <rect x="38" y="8" width="84" height="18" rx="5" fill="var(--h-ink)" />
      <path d="M44 28h72c0 12 20 16 20 34v104c0 9-7 16-16 16H40c-9 0-16-7-16-16V62c0-18 20-22 20-34z" fill="var(--card)" />
      {[...Array(k)].map((_, i) => {
        const x = 34 + (i % 6) * 16 + ((i * 7) % 5)
        const y = 162 - Math.floor(i / 6) * 14 - ((i * 5) % 4)
        return (
          <g key={i} style={i === k - 1 ? { animation: 'cae .6s var(--ease) both', transformBox: 'fill-box' } : undefined}>
            <rect x={x} y={y} width="15" height="11" rx="2" fill={TONOS[i % 5]} stroke="var(--h-ink)" strokeWidth="1" transform={`rotate(${((i * 47) % 50) - 25} ${x + 7} ${y + 5})`} />
          </g>
        )
      })}
      <path d="M44 28h72c0 12 20 16 20 34v104c0 9-7 16-16 16H40c-9 0-16-7-16-16V62c0-18 20-22 20-34z" fill="none" stroke="var(--h-ink)" strokeWidth="3" />
    </svg>
  )
}
export const PISTAS = ['Algo que comí', 'Alguien que me ayudó', 'Un recuerdo bonito', 'Algo que salió bien', 'Un rato tranquilo', 'Algo que mi cuerpo pudo']
export function Gracias({ date, day }: P) {
  const all = useNotes('gracias')
  const mine = all.filter((n) => n.data.date === date)
  const old = all.filter((n) => n.data.date < date)
  const [hint, setHint] = useState('')
  const [out, setOut] = useState<(typeof all)[number]>()
  const add = (text: string) => {
    addNote({ habit: 'gracias', tag: 'papelito', text, date })
    patchDay('gracias', date, { cuantas: mine.length + 1 })
    setHint('')
    kiara.look()
  }
  const drop = (id: string) => {
    dropNote(id)
    if (mine.length === 1) setDay('gracias', date, null, 'Hábitos')
    else patchDay('gracias', date, { cuantas: mine.length - 1 })
  }
  return {
    hero: (
      <>
        <Frasco n={all.length} className="mx-auto w-40" />
        <p className="mt-2 mb-3 text-center">{mine.length ? `${mine.length === 1 ? 'Un papelito' : `${mine.length} papelitos`} ${day}` : 'Cosas chicas. Las que sean'}</p>
        <Add key={hint} label="Agradecimiento" placeholder={hint ? `${hint}…` : 'Hoy agradezco…'} cta="Al frasco" onAdd={add} />
        <div className="mt-3 flex flex-wrap gap-2">
          {PISTAS.map((p) => (
            <Pick key={p} on={hint === p} onClick={() => setHint(hint === p ? '' : p)}>
              <span className="text-[15px]">{p}</span>
            </Pick>
          ))}
        </div>
        {!!mine.length && (
          <ul className="mt-4 rounded-2xl bg-card px-4">
            {mine.map((n) => (
              <li key={n.id} className="flex items-center justify-between gap-2 border-b border-line font-display last:border-0">
                <span className="py-2">{n.data.text}</span>
                <Quitar what={n.data.text} onClick={() => drop(n.id)} />
              </li>
            ))}
          </ul>
        )}
      </>
    ),
    more: old.length ? (
      <Panel title="Sacar uno del frasco">
        {out && (
          <div key={out.id} className="st mb-3 rounded-lg border border-[var(--h-line)] bg-[var(--h-tint)] p-4">
            <p className="font-display text-[20px]">{out.data.text}</p>
            <p className="mt-1 text-[14px] text-mute">{fecha(out.data.date, { day: 'numeric', month: 'long' })}</p>
          </div>
        )}
        <Big quiet onClick={() => setOut(pickOne(old, out))}>
          {out ? 'Sacar otro' : 'Sacar uno'}
        </Big>
      </Panel>
    ) : null,
  }
}

// ───────── Terapia: una libreta que se llena entre sesiones ─────────
export function Terapia({ date, day, ev, set }: P) {
  const [c, setC] = useCard('terapia', { next: '', hora: '', pregunta: '' })
  const llevar = useNotes('terapia', 'llevar')
  const ideas = useNotes('terapia', 'idea')
  const ejer = useNotes('terapia', 'ejercicio')
  const t = today()
  const dias = c.next ? Math.round((Date.parse(c.next) - Date.parse(t)) / 864e5) : null
  const abiertas = llevar.filter((n) => !n.data.done)
  const [post, setPost] = useState(false)
  const after = post || !!ev || (dias !== null && dias < 0)
  const cuando = dias === null ? 'Sin fecha' : dias > 1 ? `Faltan ${dias} días` : dias === 1 ? 'Es mañana' : dias === 0 ? 'Es hoy' : 'Ya pasó'
  return {
    hero: (
      <>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[14px] text-mute">Próxima sesión</p>
            <p className="font-display text-[30px] leading-tight">{cuando}</p>
            {c.next && <p className="text-ink2">{fecha(c.next, { weekday: 'long', day: 'numeric', month: 'long' })}{c.hora && `, ${c.hora}`}</p>}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input type="date" aria-label="Fecha de la próxima sesión" value={c.next} onChange={(e) => setC({ next: e.target.value })} className="field h-12 min-w-0" />
          <input type="time" aria-label="Hora de la próxima sesión" value={c.hora} onChange={(e) => setC({ hora: e.target.value })} className="field h-12 min-w-0" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-card p-1">
          {[false, true].map((x) => (
            <button key={String(x)} aria-pressed={after === x} onClick={() => setPost(x)} className={`min-h-11 rounded-full font-medium ${after === x ? 'bg-[var(--h-fill)] text-white' : ''}`}>
              {x ? 'Después' : 'Antes'}
            </button>
          ))}
        </div>
        {!after ? (
          <div className="mt-4 space-y-3">
            <Txt label="La pregunta que quiero llevar" rows={2} value={c.pregunta} placeholder="Una sola, la que más pesa" onSave={(v) => setC({ pregunta: v })} />
            <div>
              <p className="mb-1 text-[14px] text-mute">Cosas para contarle, conforme salgan</p>
              <Add label="Algo para contar en sesión" placeholder="Anótalo antes de que se te vaya" onAdd={(text) => addNote({ habit: 'terapia', tag: 'llevar', text })} />
            </div>
            {!!abiertas.length && (
              <ul className="rounded-2xl bg-card px-4">
                {abiertas.map((n) => (
                  <li key={n.id} className="flex items-center justify-between gap-2 border-b border-line last:border-0">
                    <span className="py-2">{n.data.text}</span>
                    <Quitar what={n.data.text} onClick={() => dropNote(n.id)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <Big
              onClick={() => {
                if (ev) return set(null)
                set(1)
                abiertas.forEach((n) => editNote(n.id, { done: true }))
                setC({ pregunta: '', next: addDays(date, 15) })
                setPost(true)
              }}
            >
              {ev ? `Asististe ${day}. Deshacer` : 'Asistí'}
            </Big>
            {ev && <p className="text-[14px] text-mute">Te puse la siguiente a 15 días. Ajústala arriba si cambió</p>}
            <div>
              <p className="mb-1 text-[14px] text-mute">Una idea que me llevo</p>
              <Add label="Idea de la sesión" placeholder="En tus palabras" onAdd={(text) => addNote({ habit: 'terapia', tag: 'idea', text, date })} />
            </div>
          </div>
        )}
      </>
    ),
    more: (
      <>
        <Panel title="Ejercicios entre sesiones">
          {ejer.map((n) => (
            <div key={n.id} className="flex items-center gap-2 border-b border-line">
              <button aria-pressed={!!n.data.done} onClick={() => editNote(n.id, { done: !n.data.done })} className="flex min-h-12 flex-1 items-center gap-3 text-left">
                <i className="grid size-6 shrink-0 place-items-center rounded-md border-2 border-[var(--h-fill)] text-[14px] text-white not-italic" style={{ background: n.data.done ? 'var(--h-fill)' : undefined }}>
                  {n.data.done ? '✓' : ''}
                </i>
                <span className={n.data.done ? 'text-mute line-through' : ''}>{n.data.text}</span>
              </button>
              <Quitar what={n.data.text} onClick={() => dropNote(n.id)} />
            </div>
          ))}
          <div className="mt-3">
            <Add label="Ejercicio nuevo" placeholder="Lo que te dejó de tarea" cta="Agregar" onAdd={(text) => addNote({ habit: 'terapia', tag: 'ejercicio', text })} />
          </div>
        </Panel>
        {!!ideas.length && (
          <Panel title="Ideas que me llevé">
            {ideas.slice(0, 20).map((n) => (
              <div key={n.id} className="flex items-start justify-between gap-2 border-b border-line py-2 last:border-0">
                <span>
                  <span className="block font-display text-[18px]">{n.data.text}</span>
                  <span className="text-[14px] text-mute">{fecha(n.data.date)}</span>
                </span>
                <Quitar what={n.data.text} onClick={() => dropNote(n.id)} />
              </div>
            ))}
          </Panel>
        )}
        <p className="px-1 text-[14px] text-mute">Si algo no puede esperar a la sesión, entra a <Link to="/ayuda" className="text-accent underline underline-offset-4">Ayuda</Link>. Nada de esto se le manda a Claude</p>
      </>
    ),
  }
}
