// Gastos: los números viven en Buddy. Aquí eliges qué hacer con ellos, vuelve el día que sirve y al final dices si funcionó.
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { conDeshacer, setDay, setLuego, today, type AppData } from '../data'
import { addDays, boolId, dow, range, type Ev } from '../domain'
import { abierta, avisoFechas, cambia, cerradas, enSilencio, leer, muda, paraElegir, porCerrar, revisada, siguiente, sirvieron, toca, type Eleccion, type Fila, type Periodo, type Sigue, type Sirvio, type TipoPeriodo } from '../eleccion'
import { kiara } from '../Kiara'
import { put, read, useRows } from '../store'
import { toast } from '../toast'
import { Big, Panel, Pick, color, fecha, useCard, type P } from './comun'
import { Ticket } from './oficio'

const corto = (x: string) => fecha(x, { weekday: 'short', day: 'numeric', month: 'short' })
const largo = (x: string) => (x === today() ? 'Hoy' : x === addDays(today(), 1) ? 'Mañana' : fecha(x, { weekday: 'long', day: 'numeric', month: 'long' }))
const hm = (t: string) => `${((Number(t.slice(0, 2)) + 11) % 12) + 1}:${t.slice(3)} ${t < '12:00' ? 'a. m.' : 'p. m.'}`
const lapso = (p: Pick<Periodo, 'desde' | 'hasta'>) => `${fecha(p.desde)} al ${fecha(p.hasta)}`

/** Registra la revisión de la semana una sola vez. Si ya existe, no crea otra. */
export function cierraRevision(d: AppData, date: string, detail: Record<string, unknown>, source = 'Hábitos') {
  if (revisada(d.events, date)) return () => {}
  return conDeshacer([['event', boolId('gastos', date)], ['salto', `gastos:${date}`]], () => setDay('gastos', date, 1, source, { detail }))
}
const responde = (x: Fila<Eleccion>, date: string, r: 'si' | 'no') => {
  put('eleccion', x.id, { ...x.data, respuestas: { ...x.data.respuestas, [date]: r } })
  if (r === 'si') kiara.look()
  toast(r === 'si' ? 'Va' : 'Hoy no aplica', () => put('eleccion', x.id, x.data))
}

// ── El borrador vive en el teléfono hasta que guardas ──
type Borrador = Periodo & { modo: 'repetir' | 'cambiar'; texto: string; pregunta: string; dias: string[]; hora: string; edita?: string; viene?: string }
const BK = 'rebuild.borrador.gastos'
const loadB = (): Borrador | null => {
  try {
    return JSON.parse(localStorage.getItem(BK) ?? 'null')
  } catch {
    return null
  }
}
const saveB = (b: Borrador | null) => {
  try {
    if (b) localStorage.setItem(BK, JSON.stringify(b))
    else localStorage.removeItem(BK)
  } catch {
    /* sin almacenamiento: el borrador dura lo que la pantalla */
  }
}
const deE = (id: string, e: Eleccion): Borrador => ({ tipo: e.tipo, desde: e.desde, hasta: e.hasta, modo: e.modo, texto: e.texto, pregunta: e.pregunta ?? '', dias: e.dias, hora: e.hora, edita: id })

/** El ticket: lo que elegiste, impreso tal cual. Sin montos. */
function Papel({ children, title, sub }: { children: ReactNode; title: string; sub: string }) {
  const dientes = [...Array(21)].map((_, i) => `${100 - i * 5}% ${i % 2 ? '100%' : 'calc(100% - 10px)'}`).join(',')
  return (
    <div className="mx-auto max-w-[360px] bg-card px-5 pt-5 pb-8" style={{ clipPath: `polygon(0 0,100% 0,${dientes})` }}>
      <p className="text-center font-display text-[20px] leading-tight">{title}</p>
      <p className="border-b-2 border-dashed border-line pb-3 text-center text-[14px] text-mute">{sub}</p>
      {children}
    </div>
  )
}
function Impresa({ e }: { e: Eleccion }) {
  const van = e.dias.filter((x) => x >= today())
  return (
    <Papel title={e.modo === 'repetir' ? 'Quiero repetir' : 'Quiero cambiar'} sub={lapso(e)}>
      <p className="pt-4 font-display text-[23px] leading-snug whitespace-pre-wrap">{e.texto}</p>
      <div className="mt-4 border-t-2 border-dashed border-line pt-3 text-[15px]">
        {e.dias.length ? (
          <>
            <p className="text-mute">{van.length ? 'Lo vuelves a ver' : 'Lo viste'}</p>
            <p className="font-medium">
              {(van.length ? van : e.dias).map(corto).join(', ')}, {hm(e.hora)}
            </p>
            {e.pregunta && <p className="mt-1 whitespace-pre-wrap">{e.pregunta}</p>}
          </>
        ) : (
          <p className="text-mute">Sin recordatorio. Aquí la encuentras</p>
        )}
      </div>
    </Papel>
  )
}

// ── Después de ver mis números, ¿qué quiero hacer con esto? ──
function Elegir({ d, onModo, onNada }: { d: AppData; onModo: (m: 'repetir' | 'cambiar', texto?: string) => void; onNada: () => void }) {
  const why = d.habits.gastos.why?.trim()
  const buenas = sirvieron(d.elecciones).slice(0, 4)
  const op = 'flex w-full items-center gap-3 rounded-[18px] border-2 border-b-[5px] border-[var(--h-line)] bg-card p-4 text-left active:translate-y-0.5'
  const Icono = ({ p }: { p: string }) => (
    <svg viewBox="0 0 32 32" className="size-9 shrink-0" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="var(--h-fill)" />
      <path d={p} fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
  return (
    <>
      <p className="text-center text-[15px] text-ink2">Con Buddy al día y tus números vistos</p>
      <h2 className="mt-1 text-center font-display text-[27px] leading-[1.1]">¿Qué quieres hacer con lo que viste?</h2>
      {why && <p className="mt-2 text-center text-[15px] text-ink2">Te importa porque: {why}</p>}
      <div className="mt-4 space-y-2.5">
        <button className={op} onClick={() => onModo('repetir')}>
          <Icono p="M9 14a7 7 0 0 1 12.5-3M23 18a7 7 0 0 1-12.5 3M22 7v4.5h-4.5M10 25v-4.5h4.5" />
          <span>
            <span className="block font-display text-[20px] leading-tight">Repetir algo</span>
            <span className="text-[15px] text-ink2">También un gasto que valió la pena</span>
          </span>
        </button>
        <button className={op} onClick={() => onModo('cambiar')}>
          <Icono p="M8 12h14l-4-4M24 20H10l4 4" />
          <span>
            <span className="block font-display text-[20px] leading-tight">Cambiar algo</span>
            <span className="text-[15px] text-ink2">Una sola cosa, la que tú quieras</span>
          </span>
        </button>
        <Big quiet onClick={onNada}>
          Nada que cambiar, cerrar revisión
        </Big>
      </div>
      {!!buenas.length && (
        <div className="mt-4">
          <p className="mb-2 text-[15px]">Esto ya te sirvió</p>
          <div className="space-y-2">
            {buenas.map((x) => (
              <button key={x.id} className="h-pick !min-h-12 w-full text-left leading-snug" onClick={() => onModo('repetir', x.data.texto)}>
                {x.data.texto}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

const HORAS = [['09:00', 'En la mañana'], ['14:45', 'Al terminar de comer'], ['18:30', 'Al salir del trabajo']] as const
const TIPOS: [TipoPeriodo, string][] = [['semana', 'Semana'], ['quincena', 'Quincena'], ['mes', 'Mes']]
function Formato({ b, pon, onGuardar, onCancelar }: { b: Borrador; pon: (x: Partial<Borrador>) => void; onGuardar: () => void; onCancelar: () => void }) {
  const t = today()
  const [noche, setNoche] = useState(false)
  const malas = !b.desde || !b.hasta || b.hasta < b.desde || b.hasta < t
  const todos = malas ? [] : range(b.desde, b.hasta).slice(0, 92)
  const per = (p: Periodo) => pon({ ...p, dias: b.dias.filter((x) => x >= p.desde && x <= p.hasta) })
  const hora = (h: string) => {
    if (!h) return
    setNoche(enSilencio(h))
    if (!enSilencio(h)) pon({ hora: h })
  }
  return (
    <div className="space-y-6">
      <label className="block">
        <span className="font-display text-[23px] leading-tight">{b.modo === 'repetir' ? '¿Qué quieres repetir?' : '¿Qué quieres cambiar?'}</span>
        <textarea rows={3} value={b.texto} onChange={(e) => pon({ texto: e.target.value })} placeholder="Dilo como te lo dirías a ti" className="field mt-2 resize-y" />
        <span className="mt-1 block text-[14px] text-mute">Así, tal cual, lo vas a volver a leer. Los montos se quedan en Buddy</span>
      </label>

      <div>
        <p className="font-display text-[20px]">¿Para qué periodo?</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {TIPOS.map(([k, l]) => (
            <Pick key={k} on={b.tipo === k} onClick={() => per(paraElegir(k, t))}>
              {l}
            </Pick>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-[14px] text-ink2">
          <label>
            Del
            <input type="date" value={b.desde} onChange={(e) => e.target.value && per({ tipo: 'propio', desde: e.target.value, hasta: b.hasta })} className="field h-12 min-w-0 w-full" />
          </label>
          <label>
            Al
            <input type="date" value={b.hasta} min={t} onChange={(e) => e.target.value && per({ tipo: 'propio', desde: b.desde, hasta: e.target.value })} className="field h-12 min-w-0 w-full" />
          </label>
        </div>
        <p className={`mt-1 text-[14px] ${malas ? 'font-medium' : 'text-mute'}`}>{malas ? 'El periodo tiene que terminar hoy o después, y no antes de empezar' : 'Usa las mismas fechas que tu presupuesto en Buddy, o las que quieras'}</p>
      </div>

      {!malas && (
        <div>
          <p className="font-display text-[20px]">¿Cuándo te serviría recordarlo?</p>
          <div className="mt-2 grid max-h-[280px] grid-cols-7 gap-1 overflow-y-auto" role="group" aria-label="Días para recordarlo">
            {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x) => (
              <span key={x} className="text-center text-[13px] text-mute">
                {x}
              </span>
            ))}
            {[...Array(dow(todos[0]))].map((_, i) => (
              <span key={`v${i}`} />
            ))}
            {todos.map((x) => {
              const on = b.dias.includes(x)
              return (
                <button key={x} type="button" disabled={x < t} aria-pressed={on} aria-label={fecha(x, { weekday: 'long', day: 'numeric', month: 'long' })} className="h-pick !min-h-11 !px-0 disabled:opacity-35" onClick={() => pon({ dias: on ? b.dias.filter((y) => y !== x) : [...b.dias, x].sort() })}>
                  {Number(x.slice(8))}
                </button>
              )
            })}
          </div>
          {b.dias.length ? (
            <div className="st mt-3">
              <div className="flex flex-wrap gap-2">
                {HORAS.map(([h, l]) => (
                  <Pick key={h} on={b.hora === h} onClick={() => hora(h)}>
                    {l}
                  </Pick>
                ))}
                <input type="time" aria-label="Otra hora" value={b.hora} max="19:59" onChange={(e) => hora(e.target.value)} className="field h-12 !w-auto" />
              </div>
              {noche && <p className="mt-1 text-[14px] font-medium">Desde las 8 p. m. hay silencio. Se queda a las {hm(b.hora)}</p>}
              <label className="mt-4 block">
                <span className="text-[15px]">¿Qué quieres leer ese día? Opcional</span>
                <input value={b.pregunta} onChange={(e) => pon({ pregunta: e.target.value })} placeholder="Una pregunta para ti" className="field mt-1 h-12" />
                <span className="mt-1 block text-[14px] text-mute">Si lo dejas vacío, lees lo que escribiste arriba</span>
              </label>
            </div>
          ) : (
            <p className="mt-2 text-[14px] text-mute">Toca uno o varios días. Sin ninguno, se queda aquí para cuando abras Gastos</p>
          )}
        </div>
      )}

      <div>
        <Big disabled={!b.texto.trim() || malas} className="!min-h-[58px] text-[18px] disabled:opacity-40" onClick={onGuardar}>
          {b.edita ? 'Guardar el cambio' : 'Guardar y cerrar revisión'}
        </Big>
        <button className="mx-auto mt-1 block min-h-12 px-4 text-[15px] text-ink2 underline underline-offset-4" onClick={onCancelar}>
          {b.edita ? 'Dejarla como estaba' : 'Cancelar'}
        </button>
      </div>
    </div>
  )
}

const SIRVIO: [Sirvio, string][] = [['si', 'Sí'], ['medias', 'A medias'], ['no', 'No'], ['sinprobar', 'No la probé']]
/** Fin del periodo: si sirvió y qué sigue con ella. */
function Cierre({ x, onSigue, onVolver }: { x: Fila<Eleccion>; onSigue: (s: Sigue, r: Sirvio, nota: string) => void; onVolver?: () => void }) {
  const [r, setR] = useState<Sirvio>()
  const [nota, setNota] = useState('')
  return (
    <>
      <Impresa e={x.data} />
      <h2 className="mt-4 text-center font-display text-[25px] leading-tight">¿Te sirvió?</h2>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {SIRVIO.map(([k, l]) => (
          <Pick key={k} on={r === k} onClick={() => setR(k)}>
            {l}
          </Pick>
        ))}
      </div>
      {r && (
        <div className="st mt-4 space-y-3">
          <input value={nota} onChange={(e) => setNota(e.target.value)} aria-label="Lo que notaste" placeholder="Lo que notaste, si quieres" className="field h-12" />
          <p className="text-center font-display text-[20px]">¿Qué haces con ella?</p>
          <div className="grid grid-cols-3 gap-2">
            {([['repito', 'La repito'], ['ajusto', 'La ajusto'], ['dejo', 'La dejo']] as [Sigue, string][]).map(([k, l]) => (
              <Big key={k} quiet className="!px-1" onClick={() => onSigue(k, r, nota.trim())}>
                {l}
              </Big>
            ))}
          </div>
        </div>
      )}
      {onVolver && (
        <button className="mx-auto mt-2 block min-h-12 px-4 text-[15px] text-ink2 underline underline-offset-4" onClick={onVolver}>
          Todavía no
        </button>
      )}
    </>
  )
}

/** La app no manda avisos: si quieres que suene, lo hace tu calendario. */
function Aviso({ e }: { e: Eleccion }) {
  const dias = e.dias.filter((x) => x >= today())
  if (!dias.length) return null
  const r = avisoFechas(dias, e.hora)
  const archivo = async () => {
    const f = new File([r.ics], 'un-momento.ics', { type: 'text/calendar' })
    try {
      if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] })
    } catch (x) {
      if ((x as Error).name === 'AbortError') return
    }
    const u = URL.createObjectURL(f)
    Object.assign(document.createElement('a'), { href: u, download: f.name }).click()
    setTimeout(() => URL.revokeObjectURL(u), 5000)
  }
  return (
    <Panel title="Que suene ese día">
      <p className="mb-2 text-[15px] text-ink2">Aquí lo ves al abrir la app. Si quieres un aviso, ponlo en tu calendario: dirá «Un momento para mí»</p>
      <div className="grid grid-cols-2 gap-2">
        <button className="h-quiet !min-h-12" onClick={() => void archivo()}>
          iPhone
        </button>
        <a className="h-quiet flex !min-h-12 items-center justify-center" href={r.google} target="_blank" rel="noreferrer">
          Google
        </a>
      </div>
    </Panel>
  )
}

const DIJO: Record<Sirvio, string> = { si: 'Te sirvió', medias: 'Sirvió a medias', no: 'No te sirvió', sinprobar: 'No la probaste' }
const HIZO: Record<Sigue, string> = { repito: 'la repetiste', ajusto: 'la ajustaste', dejo: 'la dejaste' }
export function Gastos({ d, date, day, isToday, ev }: P) {
  const t = today()
  const [c, setC] = useCard('gastos', { tipo: 'semana' as TipoPeriodo })
  const [b, setB] = useState<Borrador | null>(() => loadB())
  const [antes, setAntes] = useState(false)
  const [otra, setOtra] = useState(false)
  const guardaB = (x: Borrador | null) => {
    saveB(x)
    setB(x)
    if (!x || !b) window.scrollTo({ top: 0 })
  }
  const x = abierta(d.elecciones)
  const rev = ev ?? revisada(d.events, date)
  const listo = (que: string, undo: () => void) => {
    kiara.look()
    toast(que, undo)
  }
  const nada = () => listo(rev ? 'Sigue cerrada' : 'Revisión cerrada', cierraRevision(d, date, { sinCambios: true, ...(x ? { eleccion: x.id } : {}) }))
  const nuevo = (modo: Borrador['modo'], texto = '') => guardaB({ ...paraElegir(c.tipo, t), modo, texto, pregunta: '', dias: [], hora: '18:30' })
  const guardar = () => {
    if (!b) return
    const { edita, viene, pregunta, ...r } = b
    const n = { ...r, texto: r.texto.trim(), pregunta: pregunta.trim() || undefined, dias: r.dias.filter((y) => y >= r.desde && y <= r.hasta) }
    const at = new Date().toISOString()
    if (edita) {
      const e = read<Eleccion>('eleccion', edita)
      if (!e) return guardaB(null)
      put('eleccion', edita, cambia(e, n, t, at))
      // Lo pospuesto era de la versión anterior
      setLuego(`e-${edita}`, t, '')
      guardaB(null)
      return listo('Cambio guardado', () => put('eleccion', edita, e))
    }
    const id = crypto.randomUUID()
    const undo = conDeshacer([['eleccion', id], ['card', 'gastos']], () => {
      put('eleccion', id, { ...n, at, ...(viene ? { viene } : {}) } satisfies Eleccion)
      if (n.tipo !== 'propio') setC({ tipo: n.tipo })
    })
    // Si la revisión ya estaba, solo se anota que sí elegiste algo
    const un = rev
      ? conDeshacer([['event', boolId('gastos', rev.date)]], () => {
          const { sinCambios: _, ...detail } = rev.detail ?? {}
          put('event', boolId('gastos', rev.date), { ...rev, detail: { ...detail, eleccion: id } } satisfies Ev)
        })
      : cierraRevision(d, t, { eleccion: id })
    guardaB(null)
    setOtra(false)
    listo(rev ? 'Guardada' : 'Guardada, y revisión cerrada', () => {
      un()
      undo()
      guardaB(b)
    })
  }
  /** Si venías de cerrar un periodo, cancelar te regresa a «¿Te sirvió?». */
  const cancelar = () => {
    const y = b?.viene ? read<Eleccion>('eleccion', b.viene) : undefined
    if (y) put('eleccion', b!.viene!, { ...y, cierre: undefined })
    guardaB(null)
  }
  const sigue = (y: Fila<Eleccion>, s: Sigue, sirvio: Sirvio, nota: string) => {
    put('eleccion', y.id, { ...y.data, cierre: { date: t, sirvio, sigue: s, ...(nota ? { nota } : {}) } } satisfies Eleccion)
    setAntes(false)
    if (s === 'dejo') {
      setOtra(true)
      return toast('Cerrada', () => put('eleccion', y.id, y.data))
    }
    let p = siguiente(y.data)
    if (p.hasta < t) p = y.data.tipo === 'propio' ? { ...p, desde: t, hasta: addDays(t, range(p.desde, p.hasta).length - 1) } : paraElegir(y.data.tipo, t)
    guardaB({ ...p, modo: s === 'repito' ? 'repetir' : y.data.modo, texto: y.data.texto, pregunta: y.data.pregunta ?? '', dias: muda(y.data.dias, y.data, p).filter((q) => q >= t), hora: y.data.hora, viene: y.id })
  }
  const hist = cerradas(d.elecciones)
  const util = hist.filter((y) => y.data.cierre!.sirvio !== 'sinprobar')
  const lun = addDays(date, -dow(date))
  const semanas = [...Array(8)].map((_, i) => addDays(lun, -7 * (7 - i)))
  const link = 'min-h-12 px-2 text-[15px] text-ink2 underline underline-offset-4'

  let hero: ReactNode
  if (!isToday)
    hero = (
      <div className="text-center">
        <Ticket done={rev ? TODO : []} className="mx-auto w-28" />
        <p className="mt-2 font-display text-[23px]">{rev ? `Revisaste el ${corto(rev.date)}` : '¿Revisaste Buddy ese día?'}</p>
        {rev ? <p className="text-ink2">Esa semana ya cuenta, una vez</p> : <Big className="mt-3" onClick={nada}>{`Sí, el ${day}`}</Big>}
      </div>
    )
  else if (b) hero = <Formato b={b} pon={(y) => guardaB({ ...b, ...y })} onGuardar={guardar} onCancelar={cancelar} />
  else if (x && (antes || porCerrar(x.data, t))) hero = <Cierre key={x.id} x={x} onSigue={(s, r, n) => sigue(x, s, r, n)} onVolver={antes ? () => setAntes(false) : undefined} />
  else if (x)
    hero = (
      <>
        <Impresa e={x.data} />
        {!rev && (
          <>
            <p className="mt-4 text-center font-display text-[20px] leading-tight">Ya viste tus números. ¿Sigue así?</p>
            <Big className="mt-2" onClick={nada}>
              Así la dejo, cerrar revisión
            </Big>
          </>
        )}
        <Big quiet className="mt-2" onClick={() => guardaB(deE(x.id, x.data))}>
          Cambiarla
        </Big>
        <button className={`mx-auto mt-1 block ${link}`} onClick={() => setAntes(true)}>
          Cerrarla antes
        </button>
      </>
    )
  else if (rev && !otra)
    hero = (
      <>
        <Papel title="Revisión cerrada" sub={corto(rev.date)}>
          <p className="pt-4 text-center font-display text-[21px] leading-snug">{rev.detail?.chica ? 'Capturaste lo que faltaba, y cuenta' : 'Nada que cambiar por ahora'}</p>
        </Papel>
        <Big quiet className="mt-4" onClick={() => setOtra(true)}>
          Sí quiero elegir algo
        </Big>
      </>
    )
  else hero = <Elegir d={d} onModo={nuevo} onNada={() => (setOtra(false), nada())} />

  return {
    hero,
    more: b ? undefined : (
      <>
        {isToday && x && !porCerrar(x.data, t) && <Aviso e={x.data} />}
        {!!hist.length && (
          <Panel title="Lo que he elegido" side={util.length > 1 ? `${util.filter((y) => y.data.cierre!.sirvio === 'si').length} de ${util.length} te sirvieron` : undefined}>
            <ul>
              {hist.slice(0, 20).map(({ id, data: e }) => (
                <li key={id} className="border-b border-line py-2.5 last:border-0">
                  <p className="font-display text-[18px] leading-snug whitespace-pre-wrap">{e.texto}</p>
                  <p className="text-[14px] text-mute">
                    {lapso(e)}. {DIJO[e.cierre!.sirvio]}, {HIZO[e.cierre!.sigue]}
                  </p>
                  {e.cierre!.nota && <p className="mt-0.5 text-[15px]">{e.cierre!.nota}</p>}
                  {e.antes?.map((q) => (
                    <p key={q.at} className="mt-0.5 text-[14px] text-mute">
                      Antes decía: {q.texto}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Panel title="Semanas revisadas">
          <div className="grid grid-cols-8 gap-2">
            {semanas.map((l) => (
              <span key={l} className="text-center text-[12px] text-mute">
                <Ticket done={revisada(d.events, l) ? TODO : []} className="w-full" />
                {fecha(l, { day: 'numeric' })}
              </span>
            ))}
          </div>
          <Sorpresas events={d.events} />
        </Panel>
      </>
    ),
  }
}
const TODO = ['Abrí Buddy', 'Capturé lo que faltaba', 'Vi en qué se fue más', 'Pensé la semana que viene']
/** Lo que anotaste con la versión anterior sigue aquí. */
function Sorpresas({ events }: { events: Ev[] }) {
  const xs = events.filter((e) => e.habit === 'gastos' && e.detail?.sorpresa).sort((a, b) => b.date.localeCompare(a.date))
  if (!xs.length) return null
  return (
    <details className="mt-2">
      <summary className="flex min-h-11 cursor-pointer items-center font-medium">Gastos que me sorprendieron</summary>
      {xs.map((e) => (
        <p key={e.date} className="py-1 text-[15px]">
          {String(e.detail!.sorpresa)} <span className="text-mute">{corto(e.date)}</span>
        </p>
      ))}
    </details>
  )
}

// ── En Ahora y en Mi día ──
/** Lo que toca recordar ahorita. Desde las 8 p. m., nada. */
export function useMomento(d: AppData, date: string, now: string) {
  const luego = Object.fromEntries(useRows<{ hasta: string }>('luego').filter((r) => r.id.startsWith('e-') && r.id.endsWith(`:${date}`)).map((r) => [r.id.slice(2, -11), r.data.hasta]))
  if (date !== today()) return undefined
  const m = toca(d.elecciones, date, now, luego)
  if (m) return { x: m, cierre: false }
  // Si el periodo termina un día en que no toca revisar, se asoma el cierre
  const x = abierta(d.elecciones)
  const otroDia = !d.schedules.some((s) => s.habit === 'gastos' && s.from <= date && (!s.to || date <= s.to) && s.days.includes(dow(date)))
  if (x && x.data.hasta === date && otroDia && !enSilencio(now) && (luego[x.id] || '18:00') <= now) return { x, cierre: true }
  return undefined
}
/** Tus palabras, el día que pediste. No suma ni resta: solo te lo devuelve. */
export function Momento({ x, d, date, now, chica, cierre, onFin }: { x: Fila<Eleccion>; d: AppData; date: string; now: string; chica?: boolean; cierre?: boolean; onFin?: () => void }) {
  const nav = useNavigate()
  const [luego, setL] = useState(false)
  const e = x.data
  const r = e.respuestas?.[date]
  const mas = (n: number) => {
    const m = Number(now.slice(0, 2)) * 60 + Number(now.slice(3)) + n
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
  }
  const ops = ([[mas(30), 'En 30 min'], [mas(60), 'En una hora'], ['18:30', 'Al salir del trabajo']] as const).filter(([h], i) => !enSilencio(h) && (i < 2 || h > mas(60)))
  const abre = () => {
    saveB(deE(x.id, e))
    nav('/habitos/gastos')
  }
  const contesta = (q: 'si' | 'no') => {
    responde(x, date, q)
    onFin?.()
  }
  return (
    <div className="hab carta st relative rounded-[28px] p-5 pb-3" style={color(d.habits.gastos.color)}>
      <p className="text-[16px] font-medium">{cierre ? 'Hoy termina tu periodo' : date === today() ? 'Elegiste para hoy' : `Elegiste para el ${largo(date).toLowerCase()}`}</p>
      <p className="mt-1 font-display text-[28px] leading-[1.1] whitespace-pre-wrap">{cierre ? '¿Te sirvió?' : leer(e)}</p>
      {(cierre || (e.pregunta && !chica)) && <p className="mt-2 leading-snug whitespace-pre-wrap text-ink2">{e.texto}</p>}
      <div className="mt-4 space-y-2">
        {cierre ? (
          <Big className="!min-h-[56px] text-[18px]" onClick={() => nav('/habitos/gastos')}>
            Decirlo
          </Big>
        ) : r ? (
          <p className="text-center font-medium">{r === 'si' ? 'Ya lo tienes' : 'No aplicó'}</p>
        ) : (
          date <= today() && (
            <Big className="!min-h-[56px] text-[18px]" onClick={() => contesta('si')}>
              {chica ? 'Con leerlo basta' : 'Ya lo tengo'}
            </Big>
          )
        )}
        {luego && (
          <div className="st flex flex-wrap justify-center gap-2">
            {ops.map(([h, l]) => (
              <button
                key={l}
                className="h-pick"
                onClick={() => {
                  setLuego(`e-${x.id}`, date, h)
                  toast(l, () => setLuego(`e-${x.id}`, date, ''))
                }}
              >
                {l}
              </button>
            ))}
          </div>
        )}
        <div className="flex justify-between text-[15px]">
          {!r && !!ops.length && !onFin && (
            <button className="min-h-12 px-1 underline underline-offset-4" onClick={() => setL(!luego)}>
              Luego
            </button>
          )}
          {!cierre && !e.cierre && (
            <button className="min-h-12 px-1 underline underline-offset-4" onClick={abre}>
              Cambiarla
            </button>
          )}
          {!cierre && !r && date <= today() && (
            <button className="min-h-12 px-1 underline underline-offset-4" onClick={() => contesta('no')}>
              Hoy no aplica
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
/** Los botones de la revisión en Ahora. En Día difícil basta con capturar. */
export function Revisar({ d, date, chica, hecho }: { d: AppData; date: string; chica: boolean; hecho: (fn: () => void, text?: string) => void }) {
  const nav = useNavigate()
  const x = abierta(d.elecciones)
  const abre = () => nav(`/habitos/gastos${date === today() ? '' : `?d=${date}`}`)
  const reg = (detail: Record<string, unknown>) => hecho(() => void cierraRevision(d, date, detail, 'Ahora'), 'Revisión cerrada')
  if (chica)
    return (
      <>
        <Big className="!min-h-[56px] text-[18px]" onClick={() => reg({ chica: true })}>
          Ya capturé lo que faltaba
        </Big>
        <Big quiet onClick={abre}>
          Sí quiero revisarlo
        </Big>
      </>
    )
  return (
    <>
      <Big className="!min-h-[56px] text-[18px]" onClick={abre}>
        {x && porCerrar(x.data, date) ? 'Ya los vi, cerrar mi periodo' : 'Ya vi mis números'}
      </Big>
      {!(x && porCerrar(x.data, date)) && (
        <Big quiet onClick={() => reg({ sinCambios: true, ...(x ? { eleccion: x.id } : {}) })}>
          {x ? 'Mi elección sigue igual' : 'Nada que cambiar'}
        </Big>
      )}
    </>
  )
}
