// La sesión de lectura: empiezas, terminas, dices cuántas páginas y qué te quedó. Con eso se conoce tu ritmo.
import { useEffect, useState } from 'react'
import { addNote, avanzaLibro, conDeshacer, dropNote, libro, patchDay, today } from '../data'
import { boolId, iso, type Ev } from '../domain'
import { RAPIDO, cambio, consejo, delLibro, mmss, porPagina, recuerdo, ritmo, tocan, type Sesion } from '../lectura'
import { kiara } from '../Kiara'
import { put, read, remove, useRows } from '../store'
import { toast } from '../toast'
import { Big, Panel, Pick, Quitar, audio, campana, fecha, loadT, logro, reloj, saveT, useCard, useNotes, type T } from './comun'
import { LIBRO } from '../data'
import { Libro } from './oficio'

export const duracion = (s: number) => {
  const m = Math.max(1, Math.round(s / 60))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`
}
const num = (x: string) => Number(x.replace(/\D/g, '').slice(0, 5))

type Hecha = Sesion & { habitual: number; undo: () => void }
/** El reloj guarda a qué hora empezaste: sigue contando con el cel bloqueado o la app cerrada. */
export function useLectura(date: string) {
  const [c] = useCard('libros', LIBRO)
  const rows = useRows<Sesion>('lectura')
  const notas = useNotes('libros')
  const [t, setT] = useState<T | null>(() => loadT('leer'))
  const [now, setNow] = useState(Date.now)
  const [hecha, setHecha] = useState<Hecha>()
  const guarda = (n: T | null) => {
    saveT('leer', n)
    setNow(Date.now())
    setT(n)
  }
  const corre = !!t && !t.pausa
  useEffect(() => {
    if (!corre) return
    const f = () => setNow(Date.now())
    const i = setInterval(f, 500)
    document.addEventListener('visibilitychange', f)
    return () => {
      clearInterval(i)
      document.removeEventListener('visibilitychange', f)
    }
  }, [corre])
  const seg = t ? Math.max(0, ((t.pausa ?? now) - (t.start ?? now)) / 1000) : 0
  // La meta chica: suena una vez, ya cuenta, y la sesión sigue abierta
  const llego = !!t?.meta && !t.sono && seg >= t.meta
  useEffect(() => {
    if (!llego || !t) return
    if (seg - t.meta! < 60) campana()
    const dia = iso(new Date(t.start!))
    if (!read<Ev>('event', boolId('libros', dia))) patchDay('libros', dia, {})
    guarda({ ...t, sono: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [llego])
  useEffect(() => {
    if (!t?.meta || t.sono || !corre) return
    // Pantalla encendida solo mientras falta que suene
    let lock: { release(): Promise<void> } | undefined
    let off = false
    ;(navigator as Navigator & { wakeLock?: { request(k: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock
      ?.request('screen')
      .then((l) => (off ? void l.release() : (lock = l)))
      .catch(() => {})
    return () => {
      off = true
      void lock?.release().catch(() => {})
    }
  }, [t?.meta, t?.sono, corre])

  const sesiones = rows.map((r) => r.data)
  const repasos = notas.filter((n) => n.data.tag === 'repaso').map((n) => n.data)
  return {
    c, t, seg, date, rows, sesiones, repasos, notas, hecha, setHecha, guarda,
    ritmo: ritmo(sesiones, c.title),
    consejo: consejo(sesiones, repasos, c.title),
    empieza: (o: Partial<T> = {}) => {
      audio()
      window.scrollTo({ top: 0 })
      setHecha(undefined)
      guarda({ start: Date.now(), dur: 0, ...o })
    },
  }
}
type L = ReturnType<typeof useLectura>

// ── Antes: recordar lo de la vez pasada y empezar ──
function Repasar({ l }: { l: L }) {
  const [ver, setVer] = useState(false)
  const mias = l.notas.filter((n) => n.data.tag === 'recuerdo' || n.data.tag === 'idea')
  const cola = tocan(mias.map((n) => ({ id: n.id, date: n.data.date })), l.repasos, today())
  const n = mias.find((x) => x.id === cola[0])
  if (!n) return null
  const di = (extra: string) => {
    const id = addNote({ habit: 'libros', tag: 'repaso', text: n.id, extra })
    setVer(false)
    if (extra === 'si') kiara.look()
    toast(extra === 'si' ? 'Vuelve en unos días' : 'Vuelve mañana', () => dropNote(id))
  }
  return (
    <section className="st mt-4 rounded-[18px] bg-card p-4" key={n.id}>
      <p className="text-[14px] text-mute">Antes de abrir el libro{cola.length > 1 && `, ${cola.length} por recordar`}</p>
      <p className="mt-0.5 font-display text-[20px] leading-snug">
        ¿Qué recuerdas de {n.data.tag === 'idea' ? `lo que anotaste en la p. ${n.data.page}` : `lo que leíste hasta la p. ${n.data.page}`}?
      </p>
      <p className="text-[14px] text-mute">
        {n.data.extra}, {fecha(n.data.date, { day: 'numeric', month: 'long' })}
      </p>
      {ver ? (
        <>
          <p className="st mt-3 border-l-4 border-[var(--h-fill)] pl-3 whitespace-pre-wrap">{n.data.text}</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {([['si', 'Me acordé'], ['medias', 'A medias'], ['no', 'Se me fue']] as const).map(([k, x]) => (
              <button key={k} className="h-pick !min-h-12 !px-0.5 text-[15px] whitespace-nowrap" onClick={() => di(k)}>
                {x}
              </button>
            ))}
          </div>
        </>
      ) : (
        <Big quiet className="mt-3" onClick={() => setVer(true)}>
          Ya lo pensé, ver mi nota
        </Big>
      )}
    </section>
  )
}
export function Empezar({ l }: { l: L }) {
  const [rapido, setRapido] = useState(false)
  const sube = l.consejo.modo === 'sube'
  return (
    <>
      <Repasar l={l} />
      {sube && (
        <div className="mt-4">
          <div className="grid grid-cols-2 gap-2">
            <Pick on={!rapido} onClick={() => setRapido(false)}>
              A mi ritmo
            </Pick>
            <Pick on={rapido} onClick={() => setRapido(true)}>
              Un poco más rápido
            </Pick>
          </div>
          {rapido && <p className="st mt-2 text-center text-[15px] text-ink2">{l.consejo.detalle}</p>}
        </div>
      )}
      <Big className="mt-4 !min-h-[58px] text-[18px]" onClick={() => l.empieza(sube && rapido ? { rapido: true } : {})}>
        Empezar a leer
      </Big>
      <Big quiet className="mt-2" onClick={() => l.empieza({ meta: 300 })}>
        Solo 5 minutos
      </Big>
    </>
  )
}

// ── Durante y al terminar ──
export function Leyendo({ l, onFin }: { l: L; onFin: () => void }) {
  const t = l.t!
  if (t.cierra) return <Cerrar l={l} onFin={onFin} />
  const guia = t.rapido && l.ritmo ? Math.min(l.c.total, Math.floor(l.c.page + l.seg / (l.ritmo * RAPIDO))) : 0
  return (
    <div className="pb-2 text-center">
      <Libro v={l.c.page / l.c.total} title={l.c.title} className="mx-auto w-full max-w-[280px]" />
      <p className="mt-3 text-ink2">{t.pausa ? 'En pausa' : `Empezaste en la p. ${l.c.page}`}</p>
      <p className="font-display text-[64px] leading-none tabular-nums" role="timer">
        {reloj(l.seg)}
      </p>
      <p className="mt-2 text-[15px] text-ink2">
        {t.sono ? 'Ya cuenta. Si te picaste, síguele' : t.meta ? 'Suena a los 5 minutos' : guia ? `A ritmo de prueba, irías por la p. ${guia}` : 'Bloquea el cel y lee. El tiempo sigue'}
      </p>
      <Big className="mt-5 !min-h-[58px] text-[18px]" onClick={() => l.guarda({ ...t, pausa: t.pausa ?? Date.now(), cierra: true })}>
        Terminé
      </Big>
      <Big quiet className="mt-2" onClick={() => l.guarda(t.pausa ? { ...t, start: t.start! + Date.now() - t.pausa, pausa: undefined } : { ...t, pausa: Date.now() })}>
        {t.pausa ? 'Seguir' : 'Pausa'}
      </Big>
    </div>
  )
}
/** Guarda mientras escribes: en iPhone, tocar un botón no siempre saca del campo. */
function Num({ v, on }: { v: number; on: (x: number) => void }) {
  const [x, setX] = useState<string>()
  return <input inputMode="numeric" value={x ?? v} onFocus={(e) => (setX(String(v)), e.target.select())} onBlur={() => setX(undefined)} onChange={(e) => (setX(e.target.value.replace(/\D/g, '')), on(num(e.target.value)))} className="field h-14 text-center font-display text-[26px]" />
}
const CLARO = [['Me perdí', 0], ['Más o menos', 1], ['Claro', 2]] as const
function Cerrar({ l, onFin }: { l: L; onFin: () => void }) {
  const t = l.t!
  const { c } = l
  const b = t.borrador ?? {}
  const pon = (x: NonNullable<T['borrador']>) => l.guarda({ ...t, borrador: { ...b, ...x } })
  const desde = Math.min(b.desde ?? c.page, c.total)
  const pag = Math.min(b.paginas ?? 0, c.total - desde)
  const seg = b.seg ?? l.seg
  const min = Math.max(1, Math.round(seg / 60))
  // Un tiempo raro casi siempre es un cronómetro olvidado
  const raro = b.seg === undefined && (seg > 3 * 3600 || (pag > 0 && l.ritmo > 0 && seg / pag > l.ritmo * 3))
  const guardar = () => {
    const dia = iso(new Date(t.start!))
    const id = crypto.randomUUID()
    const s: Sesion = { libro: c.title, date: dia, at: new Date().toISOString(), seg: Math.round(seg), desde, paginas: pag, ...(b.claro !== undefined ? { claro: b.claro } : {}), ...(t.rapido ? { rapido: true } : {}) }
    const habitual = l.ritmo
    let r: ReturnType<typeof avanzaLibro> | undefined
    let nota: string | undefined
    const undo = conDeshacer([['event', boolId('libros', dia)], ['salto', `libros:${dia}`]], () => {
      if (pag) r = avanzaLibro(dia, desde + pag, desde)
      else if (desde !== c.page) put('card', 'libros', { ...libro(), page: desde })
      patchDay('libros', dia, { minutos: Number(read<Ev>('event', boolId('libros', dia))?.detail?.minutos ?? 0) + min })
      put('lectura', id, s)
      if (b.texto?.trim()) nota = addNote({ habit: 'libros', tag: 'recuerdo', text: b.texto.trim(), extra: c.title, page: desde + pag, date: dia })
    })
    const todo = () => {
      r?.undo()
      if (!r && desde !== c.page) put('card', 'libros', { ...libro(), page: c.page })
      undo()
      remove('lectura', id)
      if (nota) dropNote(nota)
      l.setHecha(undefined)
      l.guarda(t) // regresa a la hoja con lo que habías puesto
    }
    l.guarda(null)
    l.setHecha({ ...s, habitual, undo: todo })
    kiara.look()
    logro()
    window.scrollTo({ top: 0 })
    if (r?.fin) {
      onFin()
      toast(`Terminaste ${r.title}`)
    }
  }
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-center font-display text-[25px] leading-tight">¿Cuántas páginas leíste?</h2>
        <div className="mt-3 grid grid-cols-[56px_1fr_56px] items-center gap-2">
          <Big quiet onClick={() => pon({ paginas: Math.max(0, pag - 1) })}>
            <span aria-label="Una página menos">−</span>
          </Big>
          <input autoFocus inputMode="numeric" aria-label="Páginas leídas" placeholder="0" value={pag || ''} onChange={(e) => pon({ paginas: Math.min(num(e.target.value), c.total - desde) })} className="w-full bg-transparent text-center font-display text-[60px] leading-none outline-none placeholder:text-mute" />
          <Big quiet onClick={() => pon({ paginas: pag + 1 })}>
            <span aria-label="Una página más">+</span>
          </Big>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-[14px] text-ink2">
          <label>
            Empecé en la
            <Num v={desde} on={(x) => pon({ desde: Math.min(x, c.total) })} />
          </label>
          <label>
            Quedé en la
            <Num v={desde + pag} on={(x) => pon({ paginas: Math.max(0, Math.min(x, c.total) - desde) })} />
          </label>
          <label>
            Minutos
            <Num v={min} on={(x) => x && pon({ seg: x * 60 })} />
          </label>
        </div>
        {raro && <p className="mt-2 text-center text-[15px] font-medium">¿Se quedó corriendo? Corrige los minutos</p>}
      </div>
      <label className="block">
        <span className="font-display text-[20px] leading-snug">Sin ver el libro, ¿qué te quedó?</span>
        <textarea rows={3} value={b.texto ?? ''} onChange={(e) => pon({ texto: e.target.value })} placeholder="Una o dos ideas, con tus palabras. También puedes dictarlo" className="field mt-2 resize-y" />
        <span className="mt-1 block text-[14px] text-mute">Es opcional, y es lo que más ayuda a que se quede</span>
      </label>
      <div>
        <p className="mb-2 font-display text-[20px]">¿Qué tan claro fue?</p>
        <div className="grid grid-cols-3 gap-2">
          {CLARO.map(([x, v]) => (
            <button key={v} aria-pressed={b.claro === v} className="h-pick !min-h-14 !px-1 leading-tight" onClick={() => pon({ claro: b.claro === v ? undefined : v })}>
              {x}
            </button>
          ))}
        </div>
      </div>
      <div>
        <Big className="!min-h-[58px] text-[18px]" onClick={guardar}>
          {pag ? `Guardar ${pag} ${pag === 1 ? 'página' : 'páginas'} en ${duracion(seg)}` : 'Guardar solo el tiempo'}
        </Big>
        <div className="mt-1 flex justify-between">
          <button className="min-h-12 px-1 text-[15px] text-ink2 underline underline-offset-4" onClick={() => l.guarda({ ...t, start: t.start! + Date.now() - t.pausa!, pausa: undefined, cierra: undefined })}>
            Seguir leyendo
          </button>
          <button
            className="min-h-12 px-1 text-[15px] text-ink2 underline underline-offset-4"
            onClick={() => {
              l.guarda(null)
              toast('Sesión descartada', () => l.guarda(t))
            }}
          >
            Descartar
          </button>
        </div>
      </div>
    </div>
  )
}
/** Lo que salió de la sesión, comparado contigo en este mismo libro. */
export function Resumen({ l }: { l: L }) {
  const h = l.hecha!
  const pp = h.paginas ? h.seg / h.paginas : 0
  const dif = h.habitual && pp ? Math.round(h.habitual - pp) : 0
  return (
    <section className="st mt-4 rounded-[18px] bg-card p-4 text-center">
      <p className="font-display text-[25px] leading-tight">{h.paginas ? `${h.paginas} ${h.paginas === 1 ? 'página' : 'páginas'} en ${duracion(h.seg)}` : `${duracion(h.seg)} de lectura`}</p>
      {pp > 0 && (
        <p className="mt-1 text-ink2">
          {mmss(pp)} por página
          {h.habitual > 0 && (Math.abs(dif) < 4 ? ', igual que siempre' : dif > 0 ? `, ${mmss(dif)} menos que tu ritmo` : `, ${mmss(-dif)} más que tu ritmo`)}
        </p>
      )}
      {h.claro === 0 && <p className="mt-2 text-[15px]">Si te perdiste, regresar unas páginas también es leer bien</p>}
      <Big quiet className="mt-3" onClick={() => l.setHecha(undefined)}>
        Listo
      </Big>
      <button className="min-h-11 text-[15px] text-ink2 underline underline-offset-4" onClick={h.undo}>
        Corregir
      </button>
    </section>
  )
}

// ── Con el tiempo ──
export function Ritmo({ l }: { l: L }) {
  const xs = delLibro(l.sesiones, l.c.title)
  const r = recuerdo(l.repasos)
  const m = cambio(l.sesiones, l.c.title)
  const u = xs.slice(-12)
  const vel = u.map((s) => 3600 / porPagina([s]))
  const max = Math.max(...vel, 1)
  const todas = [...l.rows].sort((a, b) => b.data.at.localeCompare(a.data.at)).slice(0, 12)
  return (
    <Panel title="Cómo voy leyendo" side={xs.length ? 'en este libro' : undefined}>
      {xs.length > 0 && (
        <>
          <p className="font-display text-[30px] leading-none">{mmss(l.ritmo)}</p>
          <p className="mt-1 text-[15px] text-ink2">por página, unas {Math.round(3600 / l.ritmo)} por hora</p>
          {m && (
            <p className="mt-2 text-[15px]">
              Empezaste en {mmss(m.antes)} y vas en {mmss(m.ahora)}
            </p>
          )}
          {u.length > 1 && (
            <figure className="mt-4">
              <div className="flex h-24 items-end gap-1.5 border-b-2 border-line" role="img" aria-label={`Páginas por hora en tus últimas ${u.length} sesiones: ${vel.map(Math.round).join(', ')}`}>
                {u.map((s, i) => (
                  <i key={s.at} className="max-w-9 flex-1 rounded-t-md border-2 border-b-0 border-[var(--h-fill)]" style={{ height: `${Math.max(6, (vel[i] / max) * 100)}%`, background: s.claro === 2 ? 'var(--h-fill)' : s.claro === 1 ? 'var(--h-line)' : 'var(--card)' }} />
                ))}
              </div>
              <figcaption className="mt-2 text-[14px] text-mute">Más alto es más rápido. Lleno, claro; tenue, más o menos; vacío, te perdiste o no lo marcaste</figcaption>
            </figure>
          )}
        </>
      )}
      <div className={`rounded-[16px] bg-[var(--h-tint)] p-3.5 ${xs.length ? 'mt-4' : ''}`}>
        <p className="font-display text-[19px] leading-snug">{l.consejo.titulo}</p>
        <p className="text-[15px] text-ink2">{l.consejo.detalle}</p>
      </div>
      {r.de > 2 && (
        <p className="mt-3 text-[15px]">
          De las últimas {r.de} veces que intentaste recordar, volvió el {Math.round(r.v * 100)} %
        </p>
      )}
      <p className="mt-3 text-[14px] leading-snug text-mute">
        Recordar sin ver el libro{' '}
        <a href="https://pubmed.ncbi.nlm.nih.gov/25150680/" target="_blank" rel="noreferrer" className="underline underline-offset-2">
          fija más que releer
        </a>
        . Leer al doble sin perder comprensión{' '}
        <a href="https://www.psychologicalscience.org/publications/speed_reading.html" target="_blank" rel="noreferrer" className="underline underline-offset-2">
          no es realista
        </a>
        , así que aquí la velocidad sube de a poco y solo si te queda claro
      </p>
      {!!todas.length && (
        <details className="mt-2">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium">Mis sesiones</summary>
          <ul className="text-[15px]">
            {todas.map(({ id, data: s }) => (
              <li key={id} className="flex items-center justify-between gap-2 border-b border-line last:border-0">
                <span className="py-1.5 leading-snug">
                  {fecha(s.date, { weekday: 'short', day: 'numeric', month: 'short' })}: {s.paginas ? `${s.paginas} pág. en ` : ''}
                  {duracion(s.seg)}
                  <span className="block text-[14px] text-mute">
                    {s.libro}
                    {s.paginas ? `, ${mmss(s.seg / s.paginas)} por página` : ''}
                  </span>
                </span>
                <Quitar
                  what={`sesión del ${fecha(s.date)}`}
                  onClick={() => {
                    remove('lectura', id)
                    toast('Ya no cuenta para tu ritmo', () => put('lectura', id, s))
                  }}
                />
              </li>
            ))}
          </ul>
        </details>
      )}
    </Panel>
  )
}
