// El mapa de tu 2027, la mochila de objetos y el momento de hallar uno.
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { today, useData, type AppData } from '../data'
import { COLS, FILAS, INICIO, NIVELES, NOMBRE_NIVEL, OBJETOS, REGIONES, casilla, destapadas, dias, enCasilla, fechaDe, indice, nivel, region, siguiente } from '../aventura'
import { put, read } from '../store'
import { Brand, st } from '../ui'
import { color, fecha, logro } from '../habitos/comun'
import { Objeto } from '../habitos/objetos'

const U = 20
/** Hábitos con registro por día. */
const porDia = (d: AppData) => {
  const m: Record<string, Set<string>> = {}
  for (const e of d.events) (m[e.date] ??= new Set()).add(e.habit)
  return m
}
function Casillas({ d, t, rasgos }: { d: AppData; t: string; rasgos?: boolean }) {
  return useMemo(() => {
    const m = porDia(d)
    const hoy = indice(t)
    return (
      <>
        {Array.from({ length: COLS * FILAS }, (_, i) => {
          const f = fechaDe(i)
          const { x, y } = casilla(i)
          const r = region(f)
          const n = i <= hoy ? (m[f]?.size ?? 0) : 0
          const [cx, cy] = [x * U, y * U]
          return (
            <g key={i}>
              <rect x={cx} y={cy} width={U + 0.4} height={U + 0.4} fill={REGIONES[r][1]} fillOpacity={n ? Math.min(1, 0.5 + n * 0.1) : i > hoy ? 0.2 : 0.1} />
              {rasgos && i > hoy && (i * 7) % 5 === 0 && <Silueta r={r} x={cx} y={cy} />}
              {rasgos && n >= 2 && <Rasgo r={r} x={cx} y={cy} n={n} />}
            </g>
          )
        })}
        {rasgos &&
          REGIONES.map(([name], r) => {
            // Letrero a la mitad de cada mes
            const i = indice(`${r ? 2027 : 2026}-${String(r || 12).padStart(2, '0')}-16`)
            return (
              <text key={name} x={(COLS * U) / 2} y={casilla(i).y * U + 14} textAnchor="middle" fontFamily="Baloo 2, sans-serif" fontSize="15" fill="var(--ink)" stroke="var(--niebla)" strokeWidth="4" paintOrder="stroke" opacity={i > hoy ? 0.8 : 0}>
                {name}
              </text>
            )
          })}
      </>
    )
  }, [d, t, rasgos])
}
/** Lo que se alcanza a ver entre la niebla: agua, monte, árbol o llano, según la región. */
function Silueta({ r, x, y }: { r: number; x: number; y: number }) {
  const d = [0, 4, 6].includes(r) ? `M${x + 2} ${y + 11}q4-5 8 0t8 0` : [7, 11, 12].includes(r) ? `M${x + 1} ${y + 16}l6-11 4 6 3-4 5 9` : [2, 5].includes(r) ? `M${x + 10} ${y + 3}l6 11H${x + 4}zM${x + 10} ${y + 14}v4` : r === 10 ? `M${x + 4} ${y + 17}v-7l6-5 6 5v7z` : `M${x + 5} ${y + 15}l2-6 2 6M${x + 11} ${y + 15}l2-6 2 6`
  return <path d={d} fill="none" stroke={REGIONES[r][1]} strokeWidth="1.6" strokeLinejoin="round" opacity=".75" />
}
/** Con más registros en el día, la casilla crece: pasto, árbol, casa con luz. */
function Rasgo({ r, x, y, n }: { r: number; x: number; y: number; n: number }) {
  const o = 'rgb(30 40 36 / .55)'
  if (n >= 6)
    return (
      <g>
        <path d={`M${x + 4} ${y + 17}v-7l6-5 6 5v7z`} fill="#fff6e0" stroke={o} strokeWidth="1" />
        <rect x={x + 8.5} y={y + 11} width="3.4" height="3.6" fill="#e3b04b" />
      </g>
    )
  if (n >= 4) return r === 4 || r === 0 || r === 6 ? <path d={`M${x + 3} ${y + 14}h14l-3 4h-8zM${x + 10} ${y + 13}V${y + 3}l6 9z`} fill="#fff6e0" stroke={o} strokeWidth=".8" /> : <path d={`M${x + 10} ${y + 2}l6 11H${x + 4}zM${x + 9} ${y + 13}h2v5h-2z`} fill={o} />
  return <path d={`M${x + 5} ${y + 15}l2-5 2 5M${x + 11} ${y + 11}l2-5 2 5`} fill="none" stroke={o} strokeWidth="1.4" />
}
export function MiniMapa({ d, className = '' }: { d: AppData; className?: string }) {
  const t = today()
  const p = casilla(indice(t))
  return (
    <svg viewBox={`0 0 ${COLS * U} ${FILAS * U}`} className={`mapa ${className}`} aria-hidden="true">
      <Casillas d={d} t={t} />
      <circle cx={p.x * U + 10} cy={p.y * U + 10} r="17" fill="var(--rose)" stroke="#fff" strokeWidth="6" />
    </svg>
  )
}

export default function Aventura() {
  const d = useData()
  const t = today()
  const hoy = indice(t)
  const m = useMemo(() => porDia(d), [d])
  const [sel, setSel] = useState(hoy)
  const [obj, setObj] = useState<string>()
  const p = casilla(Math.min(hoy, COLS * FILAS - 1))
  const s = casilla(sel)
  const f = fechaDe(sel)
  const r = region(f)
  const list = Object.entries(d.habits).filter(([id]) => OBJETOS[id]).sort(([, a], [, b]) => a.order - b.order)
  const hechos = [...(m[f] ?? [])].map((id) => d.habits[id]).filter(Boolean)
  return (
    <div className="pb-40">
      <div className="px-5">
        <Brand />
        <h1 {...st(0)} className="st font-display text-[32px] leading-tight ">
          {REGIONES[region(t)]?.[0] ?? 'Tu mapa'}
        </h1>
        <p className="mt-1 text-ink2">
          Cada día con algo registrado destapa una casilla. Llevas {destapadas(d, t)}
        </p>
      </div>
      <svg
        viewBox={`0 0 ${COLS * U} ${FILAS * U}`}
        className="mapa st mt-4 block w-full touch-manipulation"
        role="img"
        aria-label={`Mapa de tu año con ${destapadas(d, t)} casillas destapadas`}
        onClick={(e) => {
          const b = e.currentTarget.getBoundingClientRect()
          const x = Math.min(COLS - 1, Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * COLS)))
          const y = Math.min(FILAS - 1, Math.max(0, Math.floor(((e.clientY - b.top) / b.height) * FILAS)))
          setSel(enCasilla(x, y))
        }}
      >
        <defs>
          <clipPath id="yo">
            <circle cx={p.x * U + 10} cy={p.y * U + 10} r="13" />
          </clipPath>
        </defs>
        <Casillas d={d} t={t} rasgos />
        {sel !== hoy && <rect x={s.x * U + 1} y={s.y * U + 1} width={U - 2} height={U - 2} fill="none" stroke="var(--ink)" strokeWidth="2.5" rx="3" />}
        <circle cx={p.x * U + 10} cy={p.y * U + 10} r="15" fill="var(--rose)" stroke="#fff" strokeWidth="2" />
        <image href={`${import.meta.env.BASE_URL}kiara-icon-192.png`} x={p.x * U - 3} y={p.y * U - 3} width="26" height="26" clipPath="url(#yo)" />
      </svg>
      <section className="mx-5 mt-3 sheet p-4" aria-live="polite">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-display text-[19px] first-letter:uppercase">{fecha(f, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <span className="shrink-0 text-[14px] text-mute">{sel > hoy ? 'Con niebla' : REGIONES[r][0]}</span>
        </div>
        {hechos.length ? (
          <p className="mt-1 text-[15px]">{hechos.map((h) => h.name).join(', ')}</p>
        ) : (
          <p className="mt-1 text-[15px] text-mute">{sel > hoy ? 'Se abre cuando llegues' : 'Sin registros. Todavía puedes destaparla'}</p>
        )}
        {sel <= hoy && f >= INICIO && (
          <Link to={`/dia${sel === hoy ? '' : `?d=${f}`}`} className="mt-2 inline-flex min-h-11 items-center text-accent underline underline-offset-4">
            {hechos.length ? 'Abrir el día' : 'Completar el día'}
          </Link>
        )}
      </section>

      <div className="mt-8 px-5">
        <h2 className="font-display text-[26px]">Mochila</h2>
        <p className="mb-3 text-[15px] text-mute">Un objeto por hábito. Mejoran a los 7, 30 y 100 días, y no se pierden</p>
        <div className="grid grid-cols-4 gap-2">
          {list.map(([id, h]) => {
            const lv = nivel(dias(d, id, t))
            return (
              <button key={id} aria-pressed={obj === id} aria-label={lv ? OBJETOS[id].name : `Objeto por hallar de ${h.name}`} onClick={() => setObj(obj === id ? undefined : id)} className="hab aspect-square rounded-2xl p-2 aria-pressed:outline-2 aria-pressed:outline-[var(--h-fill)]" style={{ ...color(h.color), background: lv ? 'var(--h-tint)' : 'var(--soft)' }}>
                <Objeto id={id} nivel={lv} className="size-full" />
              </button>
            )
          })}
        </div>
        {obj && <Ficha id={obj} d={d} t={t} />}
      </div>
    </div>
  )
}
function Ficha({ id, d, t }: { id: string; d: AppData; t: string }) {
  const n = dias(d, id, t)
  const lv = nivel(n)
  const nx = siguiente(n)
  return (
    <section key={id} className="hab st sheet mt-3 p-4" style={color(d.habits[id].color)}>
      <p className="font-display text-[20px]">{lv ? OBJETOS[id].name : 'Por hallar'}</p>
      <p className="text-[15px] text-ink2">{lv ? OBJETOS[id].perk : `Aparece con tu primer día de ${d.habits[id].name.toLowerCase()}`}</p>
      <p className="mt-2 text-[14px] text-mute">
        {NOMBRE_NIVEL[lv]}, {n} {n === 1 ? 'día' : 'días'}
        {nx && lv ? `. A los ${nx} pasa a ${NOMBRE_NIVEL[lv + 1].toLowerCase()}` : ''}
      </p>
      <Link to={`/habitos/${id}`} className="h-big mt-3 flex items-center justify-center">
        Ir a {d.habits[id].name}
      </Link>
    </section>
  )
}

/** Aparece cuando un objeto se halla o sube de nivel. La primera vez toma nota en silencio de lo que ya tenías. */
export function Hallazgo() {
  const d = useData()
  const { pathname } = useLocation()
  const t = today()
  const [ver, setVer] = useState<{ id: string; lv: number; otros: string[] }>()
  useEffect(() => {
    const now: Record<string, number> = {}
    for (const id of Object.keys(OBJETOS)) now[id] = nivel(dias(d, id, t))
    const seen = read<Record<string, number>>('card', 'mochila')
    if (!seen) return put('card', 'mochila', now)
    const nuevos = Object.keys(now).filter((k) => now[k] > (seen[k] ?? 0))
    const id = nuevos[0]
    // Nunca en Ayuda ni a medio registro: espera a que salgas de la pantalla del hábito
    if (!id || ver || pathname.startsWith('/ayuda') || pathname.startsWith('/habitos/')) return
    // Espera a que dejes de registrar (cada registro reinicia la cuenta) y a que no estés escribiendo; todo sale en un solo aviso
    let w: ReturnType<typeof setTimeout>
    const abre = () => {
      if (document.activeElement?.matches('input, textarea')) return void (w = setTimeout(abre, 1500))
      put('card', 'mochila', { ...seen, ...Object.fromEntries(nuevos.map((k) => [k, now[k]])) })
      setVer({ id, lv: now[id], otros: nuevos.slice(1) })
      logro()
    }
    w = setTimeout(abre, 4300)
    return () => clearTimeout(w)
  }, [d, t, ver, pathname])
  useEffect(() => {
    if (pathname.startsWith('/ayuda')) setVer(undefined)
  }, [pathname])
  if (!ver) return null
  const o = OBJETOS[ver.id]
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="hallazgo" className="hab fixed inset-0 z-50 grid place-items-center bg-[color-mix(in_oklab,var(--h)_84%,black)] px-8 text-center text-white" style={color(d.habits[ver.id].color)}>
      <div className="max-w-sm">
        <div className="relative mx-auto size-52">
          <svg viewBox="0 0 200 200" className="absolute inset-0" style={{ animation: 'gira 24s linear infinite' }} aria-hidden="true">
            {[...Array(12)].map((_, i) => (
              <path key={i} d="M100 100L92 4h16z" fill="#ffe08a" opacity=".38" transform={`rotate(${i * 30} 100 100)`} />
            ))}
          </svg>
          <div className="claro absolute inset-9 rounded-full p-5" style={{ animation: 'halla .8s var(--ease) both' }}>
            <Objeto id={ver.id} nivel={ver.lv} className="size-full" />
          </div>
        </div>
        <p className="mt-4 text-[16px]">{ver.lv === 1 ? 'Hallaste' : `${NOMBRE_NIVEL[ver.lv]}, con ${NIVELES[ver.lv - 1]} días`}</p>
        <h2 id="hallazgo" className="font-display text-[40px] leading-none">
          {o.name}
        </h2>
        <p className="mt-2 text-[17px]">{o.perk}</p>
        {!!ver.otros.length && (
          <div className="mt-5">
            <p className="text-[15px]">{ver.otros.length === 1 ? 'Y otro más' : `Y ${ver.otros.length} más`}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {ver.otros.map((k) => (
                <span key={k} className="hab size-14 rounded-[18px] bg-white p-1.5" style={color(d.habits[k].color)} title={OBJETOS[k].name}>
                  <Objeto id={k} nivel={nivel(dias(d, k, t))} className="size-full" />
                </span>
              ))}
            </div>
          </div>
        )}
        <button autoFocus onClick={() => setVer(undefined)} className="h-big mt-7 !min-h-14 !bg-white text-[18px] !text-[color-mix(in_oklab,var(--h)_66%,black)] !border-b-[color-mix(in_oklab,var(--h)_45%,white)]">
          A la mochila
        </button>
      </div>
    </div>
  )
}
