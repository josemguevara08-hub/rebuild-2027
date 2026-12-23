// Camila, Libros, Francés, Ukelele y Gastos.
import { useEffect, useRef, useState } from 'react'
import { addNote, dropNote, editNote, patchDay, setDay, today, updateHabit } from '../data'
import { addDays, dow, range } from '../domain'
import { kiara } from '../Kiara'
import { toast } from '../toast'
import { Add, Big, Out, Panel, Pick, Quitar, Ring, Txt, audio, fecha, pickOne, reloj, tono, useCard, useNotes, useTimer, type P } from './comun'

// ───────── Camila: cuatro gestos y cuatro listas ─────────
const GESTOS = [
  ['escuchar', 'La escuché'],
  ['preparar', 'Preparé algo'],
  ['cumplir', 'Cumplí lo que dije'],
  ['pausar', 'Pausé antes de reaccionar'],
] as const
/** Una flor de cuatro pétalos: cada gesto llena el suyo. */
export function Flor({ on, className = '' }: { on: string[]; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={`${on.length} de 4 gestos`}>
      {GESTOS.map(([g], i) => (
        <path key={g} d="M60 60C36 48 34 18 60 8c26 10 24 40 0 52z" transform={`rotate(${i * 90 + 45} 60 60)`} fill={on.includes(g) ? 'var(--h-fill)' : 'var(--card)'} stroke="var(--h-ink)" strokeWidth="2" style={{ transition: 'fill .4s' }} />
      ))}
      <circle cx="60" cy="60" r="11" fill="#e3b04b" stroke="var(--h-ink)" strokeWidth="2" />
    </svg>
  )
}
const LISTAS = [
  ['interes', 'Le gusta', 'Algo que mencionó y quieres recordar'],
  ['fecha', 'Fechas', 'Qué es'],
  ['plan', 'Planes', 'Algo para hacer juntos'],
  ['compromiso', 'Le dije que', 'Lo que quedaste de hacer'],
] as const
export function Camila({ d, date, ev, set }: P) {
  const got = (ev?.detail?.gestos as string[]) ?? []
  const [tab, setTab] = useState<(typeof LISTAS)[number][0]>('compromiso')
  const [when, setWhen] = useState('')
  const [idea, setIdea] = useState<string>()
  const con = useTimer('con-ella', () => mark('escuchar', true), true)
  const all = useNotes('camila')
  const list = all.filter((n) => n.data.tag === tab).sort((a, b) => Number(!!a.data.done) - Number(!!b.data.done) || (a.data.when ?? '9').localeCompare(b.data.when ?? '9'))
  const mark = (g: string, only = false) => {
    const has = got.includes(g)
    if (has && only) return
    const next = has ? got.filter((x) => x !== g) : [...got, g]
    if (!next.length) return set(null)
    if (!has) kiara.look()
    patchDay('camila', date, { gestos: next }, 1)
  }
  const wk = range(addDays(date, -dow(date)), addDays(date, 6 - dow(date)))
  const semana = d.events.filter((e) => e.habit === 'camila' && wk.includes(e.date))
  const t = today()
  const prox = all.filter((n) => n.data.tag === 'fecha' && n.data.when && n.data.when >= t).sort((a, b) => a.data.when!.localeCompare(b.data.when!))[0]
  const planes = all.filter((n) => n.data.tag === 'plan' && !n.data.done).map((n) => n.data.text)
  const L = LISTAS.find((x) => x[0] === tab)!
  if (con.on)
    return {
      hero: (
        <div className="py-8 text-center">
          <Flor on={['escuchar']} className="mx-auto w-28" />
          <p className="mt-6 font-display text-[28px] leading-tight">Voltea el cel y quédate con ella</p>
          <p className="mt-2 text-ink2">Se apunta solo en {Math.max(1, Math.ceil(con.left / 60))} min</p>
          <Big quiet className="mt-8" onClick={con.stop}>
            Salir
          </Big>
        </div>
      ),
    }
  return {
    hero: (
      <>
        <Flor on={got} className="mx-auto w-40" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          {GESTOS.map(([g, l]) => (
            <button key={g} aria-pressed={got.includes(g)} onClick={() => mark(g)} className="h-pick !min-h-14 !rounded-[14px] !px-2 leading-tight">
              {l}
            </button>
          ))}
        </div>
        <Big className="mt-3" onClick={() => con.start(20 * 60)}>
          Voy a escucharla sin el cel, 20 min
        </Big>
        {ev && !ev.detail && <p className="mt-2 text-center text-[14px] text-mute">Día registrado. Toca un gesto si quieres detallarlo</p>}
      </>
    ),
    more: (
      <>
        {(prox || !!planes.length) && (
          <Panel>
            {prox && (
              <p>
                <span className="font-display text-[19px]">{prox.data.text}</span>
                <span className="block text-[15px] text-mute">
                  {fecha(prox.data.when!, { day: 'numeric', month: 'long' })}, {((x) => (x === 0 ? 'es hoy' : x === 1 ? 'es mañana' : `faltan ${x} días`))(Math.round((Date.parse(prox.data.when!) - Date.parse(t)) / 864e5))}
                </span>
              </p>
            )}
            {!!planes.length && (
              <div className={prox ? 'mt-4 border-t border-line pt-4' : ''}>
                {idea && <p key={idea} className="st mb-3 font-display text-[20px]">{idea}</p>}
                <Big quiet onClick={() => setIdea(pickOne(planes, idea))}>
                  {idea ? 'Otro plan' : 'Elígeme un plan'}
                </Big>
              </div>
            )}
          </Panel>
        )}
        <Panel>
          <div className="mb-3 flex flex-wrap gap-2">
            {LISTAS.map(([k, l]) => (
              <Pick key={k} on={tab === k} onClick={() => setTab(k)}>
                {l}
              </Pick>
            ))}
          </div>
          {(tab === 'fecha' || tab === 'compromiso') && <input type="date" aria-label="Para cuándo" value={when} onChange={(e) => setWhen(e.target.value)} className="field mb-2 h-12" />}
          <Add
            key={tab}
            label={L[1]}
            placeholder={L[2]}
            cta="Agregar"
            onAdd={(text) => {
              addNote({ habit: 'camila', tag: tab, text, ...(when && (tab === 'fecha' || tab === 'compromiso') ? { when } : {}) })
              setWhen('')
            }}
          />
          <ul className="mt-2">
            {list.map((n) => (
              <li key={n.id} className="flex items-center gap-2 border-b border-line last:border-0">
                <button
                  disabled={tab === 'interes' || tab === 'fecha'}
                  aria-pressed={!!n.data.done}
                  className="min-h-12 flex-1 text-left"
                  onClick={() => {
                    editNote(n.id, { done: !n.data.done })
                    if (tab === 'compromiso' && !n.data.done) mark('cumplir', true)
                  }}
                >
                  <span className={n.data.done ? 'text-mute line-through' : ''}>{n.data.text}</span>
                  {n.data.when && <span className="block text-[14px] text-mute">{fecha(n.data.when)}</span>}
                </button>
                <Quitar what={n.data.text} onClick={() => dropNote(n.id)} />
              </li>
            ))}
          </ul>
          {!list.length && <p className="mt-3 text-[14px] text-mute">Vacía. Solo vive en esta tarjeta</p>}
        </Panel>
        <Panel title="Esta semana">
          {GESTOS.map(([g, l]) => {
            const n = semana.filter((e) => (e.detail?.gestos as string[] | undefined)?.includes(g)).length
            return (
              <div key={g} className="flex items-center justify-between py-1.5">
                <span className="text-[15px]">{l}</span>
                <span className="flex gap-1" aria-label={`${n} días`}>
                  {[...Array(7)].map((_, i) => (
                    <i key={i} className="size-3 rounded-full border border-[var(--h-fill)]" style={{ background: i < n ? 'var(--h-fill)' : undefined }} />
                  ))}
                </span>
              </div>
            )
          })}
        </Panel>
      </>
    ),
  }
}

// ───────── Libros: el libro abierto donde lo dejaste ─────────
export const LIBRO = { title: 'Kitchen Confidential', author: 'Anthony Bourdain', page: 200, total: 312 }
export function Libro({ v, title, className = '' }: { v: number; title?: string; className?: string }) {
  // El canto de las páginas leídas crece a la izquierda y el de las pendientes se adelgaza a la derecha
  const l = 4 + v * 16
  const r = 20 - v * 16
  return (
    <svg viewBox="0 0 280 170" className={className} aria-hidden="true">
      <path d="M10 26h126v132H10zM144 26h126v132H144z" fill="var(--h-ink)" />
      {[...Array(6)].map((_, i) => (
        <g key={i} fill="var(--card)" stroke="var(--h-line)">
          <path d={`M${16 + l - (i * l) / 5} 20 Q80 ${8 + i} 140 24V150Q80 ${134 + i} ${16 + l - (i * l) / 5} 148z`} />
          <path d={`M${264 - r + (i * r) / 5} 20 Q200 ${8 + i} 140 24V150Q200 ${134 + i} ${264 - r + (i * r) / 5} 148z`} />
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M156 ${46 + i * 14}q44-9 ${i === 5 ? 50 : 88}-3`} stroke="var(--h-line)" strokeWidth="2.5" fill="none" />
      ))}
      <foreignObject x="34" y="38" width="92" height="90">
        <p style={{ font: '500 15px/1.15 Literata, serif', color: 'var(--ink)' }}>{title}</p>
      </foreignObject>
      <path d="M140 20V150" stroke="var(--h-line)" strokeWidth="2" />
      <path d="M226 12v58l8-8 8 8V11z" fill="var(--rose)" />
    </svg>
  )
}
export function Libros({ d, date, day, ev }: P) {
  const [c, setC] = useCard('libros', LIBRO)
  const [p, setP] = useState(c.page)
  const [nuevo, setNuevo] = useState(false)
  const [f, setF] = useState({ title: '', author: '', total: '' })
  const t = useTimer('leer', (dur) => patchDay('libros', date, { minutos: Number(ev?.detail?.minutos ?? 0) + dur / 60 }))
  const [ajusta, setAjusta] = useState(false)
  const ideas = useNotes('libros', 'idea')
  const fin = useNotes('libros', 'terminado')
  const last = ideas.find((n) => n.data.extra === c.title)
  useEffect(() => setP(c.page), [c.page, c.title])
  const recent = d.events.filter((e) => e.habit === 'libros' && Number(e.detail?.paginas) > 0).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7)
  const ritmo = recent.length ? recent.reduce((a, e) => a + Number(e.detail!.paginas), 0) / recent.length : 10
  const quedan = Math.ceil((c.total - p) / ritmo)
  const saveTo = (to: number) => {
    const was = c.page
    const antes = ev
    const paginas = Math.max(0, to - was) + Number(ev?.detail?.paginas ?? 0)
    patchDay('libros', date, { paginas, hasta: to })
    setC({ page: to })
    updateHabit('libros', { measure: `${c.title}, p. ${to} de ${c.total}` })
    setAjusta(false)
    kiara.look()
    if (to >= c.total) {
      addNote({ habit: 'libros', tag: 'terminado', text: c.title, extra: c.author, page: c.total })
      setNuevo(true)
      return toast(`Terminaste ${c.title}`)
    }
    toast(`Vas en la ${to}`, () => {
      setC({ page: was })
      updateHabit('libros', { measure: `${c.title}, p. ${was} de ${c.total}` })
      setDay('libros', date, antes?.value ?? null, 'Hábitos', antes?.detail ? { detail: antes.detail } : {})
    })
  }
  return {
    hero: (
      <>
        <Libro v={p / c.total} title={c.title} className="w-full" />
        <p className="mt-1 text-center font-display text-[22px]">
          Página {c.page} de {c.total}
        </p>
        {last && !t.on && (
          <p className="mt-1 text-center text-[15px] text-ink2">
            Lo último que anotaste: “{last.data.text}”
          </p>
        )}
        {t.on ? (
          <div className="mt-3 text-center">
            <Ring v={t.passed / t.dur} size={150}>
              <span className="font-display text-[34px] leading-none">{reloj(t.left)}</span>
            </Ring>
            <p className="mt-2 text-[15px] text-ink2">Al sonar ya cuenta. Si te picaste, síguele</p>
            <button onClick={t.stop} className="min-h-11 text-[15px] text-mute underline underline-offset-4">
              Parar
            </button>
          </div>
        ) : (
          <Big className="mt-4" onClick={() => t.start(300)}>
            Leer solo 5 minutos
          </Big>
        )}
        <p className="mt-4 mb-2 text-center text-[15px]">¿Ya leíste? Toca cuántas páginas</p>
        <div className="grid grid-cols-4 gap-2">
          {[1, 5, 10, 20].map((n) => (
            <Big key={n} quiet onClick={() => saveTo(Math.min(c.total, c.page + n))}>
              +{n}
            </Big>
          ))}
        </div>
        {ev && <p className="mt-3 text-center">{Number(ev.detail?.paginas) > 0 ? `${ev.detail!.paginas} páginas ${day}` : `Leíste ${day}`}</p>}
        {ajusta ? (
          <div className="st mt-3 rounded-2xl bg-card p-4">
            <div className="flex items-center justify-between">
              <button aria-label="Una página menos" className="size-12 text-[26px]" onClick={() => setP(Math.max(0, p - 1))}>
                −
              </button>
              <input type="number" inputMode="numeric" aria-label="Página actual" value={p} onChange={(e) => setP(Math.min(c.total, Math.max(0, Number(e.target.value))))} className="w-28 bg-transparent text-center font-display text-[40px] leading-none outline-none" />
              <button aria-label="Una página más" className="size-12 text-[26px]" onClick={() => setP(Math.min(c.total, p + 1))}>
                +
              </button>
            </div>
            <input type="range" aria-label="Avance en el libro" min={0} max={c.total} value={p} onChange={(e) => setP(Number(e.target.value))} />
            <Big onClick={() => saveTo(p)}>Guardar página {p}</Big>
          </div>
        ) : (
          <button onClick={() => setAjusta(true)} className="mx-auto mt-1 block min-h-11 text-[15px] text-accent underline underline-offset-4">
            Poner la página exacta
          </button>
        )}
        {p < c.total && (
          <p className="mt-1 text-center text-[14px] text-mute">
            {recent.length ? `A tu ritmo de ${Math.round(ritmo)}` : 'Con 10'} páginas al día lo terminas el {fecha(addDays(date, quedan), { day: 'numeric', month: 'long' })}
          </p>
        )}
      </>
    ),
    more: (
      <>
        <Panel title="Algo que quiero recordar">
          <Add key={c.page} label="Idea o pasaje" placeholder={`Idea de la p. ${p}`} onAdd={(text) => addNote({ habit: 'libros', tag: 'idea', text, extra: c.title, page: p })} />
          {ideas.slice(0, 12).map((n) => (
            <div key={n.id} className="flex items-start justify-between gap-2 border-b border-line py-2 last:border-0">
              <span>
                <span className="block font-display text-[18px]">{n.data.text}</span>
                <span className="text-[14px] text-mute">
                  {n.data.extra}, p. {n.data.page}
                </span>
              </span>
              <Quitar what={n.data.text} onClick={() => dropNote(n.id)} />
            </div>
          ))}
        </Panel>
        <Panel title="Mi librero" side={<button className="min-h-11 text-accent underline underline-offset-4" onClick={() => setNuevo(!nuevo)}>{nuevo ? 'Cancelar' : 'Cambiar de libro'}</button>}>
          {nuevo ? (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (!f.title.trim() || !Number(f.total)) return
                setC({ title: f.title.trim(), author: f.author.trim(), page: 0, total: Number(f.total) })
                updateHabit('libros', { measure: `${f.title.trim()}, p. 0 de ${Number(f.total)}` })
                setNuevo(false)
                setF({ title: '', author: '', total: '' })
              }}
            >
              <input className="field h-12" placeholder="Título" aria-label="Título" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
              <input className="field h-12" placeholder="Autor" aria-label="Autor" value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} />
              <input className="field h-12" placeholder="Páginas" aria-label="Páginas" inputMode="numeric" value={f.total} onChange={(e) => setF({ ...f, total: e.target.value.replace(/\D/g, '') })} />
              <button type="submit" className="h-big">
                Empezar este libro
              </button>
            </form>
          ) : (
            <div className="flex h-32 items-end gap-1 overflow-x-auto border-b-[6px] border-[var(--h-ink)]">
              {[{ id: 'now', text: c.title, page: c.total, now: true }, ...fin.map((n) => ({ id: n.id, text: n.data.text, page: n.data.page ?? 200, now: false }))].map((b, i) => (
                <span key={b.id} title={b.text} className="flex shrink-0 items-center justify-center rounded-t-sm px-1 text-[12px] leading-none text-white" style={{ writingMode: 'vertical-rl', height: 92 + ((i * 13) % 28), width: Math.min(44, 18 + b.page / 24), background: b.now ? 'var(--h-line)' : i % 2 ? 'var(--h-fill)' : 'var(--h-ink)', color: b.now ? 'var(--ink)' : undefined }}>
                  <span className="max-h-24 truncate">{b.text}</span>
                </span>
              ))}
              {!fin.length && <span className="self-center pl-3 text-[14px] text-mute">{c.page / c.total > 0.5 ? 'El primero ya va a más de la mitad' : 'Aquí se paran los que termines'}</span>}
            </div>
          )}
        </Panel>
      </>
    ),
  }
}

// ───────── Francés: tarjetas para decir en voz alta ─────────
const FRASES: [string, string][] = [
  ['Je voudrais un café, s’il vous plaît.', 'Quisiera un café, por favor.'],
  ['Vous avez une table pour deux ?', '¿Tienen mesa para dos?'],
  ['Je travaille dans la restauration.', 'Trabajo en restaurantes.'],
  ['Qu’est-ce que vous me conseillez ?', '¿Qué me recomienda?'],
  ['Je n’ai pas compris, vous pouvez répéter ?', 'No entendí, ¿puede repetir?'],
  ['Ça fait longtemps que j’apprends le français.', 'Llevo tiempo aprendiendo francés.'],
  ['C’était délicieux, merci beaucoup.', 'Estuvo delicioso, muchas gracias.'],
  ['Je viens de Mexico.', 'Soy de la Ciudad de México.'],
  ['On se voit demain ?', '¿Nos vemos mañana?'],
  ['J’ai une chienne qui s’appelle Kiara.', 'Tengo una perrita que se llama Kiara.'],
  ['Je suis en train de lire un livre sur la cuisine.', 'Estoy leyendo un libro sobre cocina.'],
  ['Ça dépend du jour.', 'Depende del día.'],
  ['Je ne suis pas d’accord, mais je comprends.', 'No estoy de acuerdo, pero entiendo.'],
  ['Tu as bien dormi ?', '¿Dormiste bien?'],
]
const di = (text: string) => {
  try {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'fr-FR'
    u.rate = 0.88
    const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith('fr'))
    if (v) u.voice = v
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  } catch {
    toast('Este teléfono no tiene voz en francés')
  }
}
export function Frances({ date, ev, set }: P) {
  const mias = useNotes('frances', 'frase')
  const dichas = useNotes('frances', 'dicha')
  const mazo: [string, string][] = [...mias.map((n) => [n.data.text, n.data.extra ?? ''] as [string, string]), ...FRASES]
  const base = Math.floor(Date.parse(date) / 864e5) % mazo.length
  const [k, setK] = useState(0)
  const [flip, setFlip] = useState(false)
  const [fr, es] = mazo[(base + k) % mazo.length]
  const [f, setF] = useState({ fr: '', es: '' })
  const next = () => {
    setFlip(false)
    setK(k + 1)
  }
  const mes = dichas.filter((n) => n.data.date > addDays(today(), -30)).length
  return {
    hero: (
      <>
        <div className="grid grid-cols-2 gap-2">
          <Out href="https://www.duolingo.com/learn">Abrir Duolingo</Out>
          <Big onClick={() => set(ev ? null : 1)}>{ev ? 'Lección hecha ✓' : 'Hice mi lección'}</Big>
        </div>
        <div key={k} className="st relative mt-6">
          <i aria-hidden="true" className="absolute inset-x-4 -top-2 h-10 rounded-2xl border border-[var(--h-line)] bg-card opacity-70" />
          <button onClick={() => setFlip(!flip)} aria-label={flip ? 'Ver en español' : 'Ver en francés'} className="relative block min-h-[172px] w-full rounded-2xl border border-[var(--h-line)] bg-card p-5 text-center">
            <span className="block text-[14px] text-mute">{flip ? 'Dila en voz alta' : '¿Cómo lo dirías?'}</span>
            <span className="mt-4 block font-display text-[25px] leading-snug" lang={flip ? 'fr' : 'es'}>
              {flip ? fr : es || fr}
            </span>
            <span className="mt-4 block text-[14px] text-mute">{flip ? '' : 'Toca para ver la frase'}</span>
          </button>
        </div>
        {flip ? (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Big quiet onClick={() => di(fr)}>
              Escuchar
            </Big>
            <Big
              onClick={() => {
                addNote({ habit: 'frances', tag: 'dicha', text: fr })
                patchDay('frances', date, { voz: Number(ev?.detail?.voz ?? 0) + 1 })
                kiara.look()
                next()
              }}
            >
              La dije
            </Big>
          </div>
        ) : (
          <Big quiet className="mt-2" onClick={next}>
            Otra frase
          </Big>
        )}
        {mes > 0 && <p className="mt-3 text-center text-[15px]">{mes === 1 ? 'Una frase dicha' : `${mes} frases dichas`} en voz alta en 30 días</p>}
      </>
    ),
    more: (
      <Panel title="Mis frases" side={mias.length || undefined}>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!f.fr.trim()) return
            addNote({ habit: 'frances', tag: 'frase', text: f.fr.trim(), extra: f.es.trim() })
            setF({ fr: '', es: '' })
            toast('Entró a tus tarjetas')
          }}
        >
          <input lang="fr" className="field h-12" placeholder="En francés" aria-label="Frase en francés" value={f.fr} onChange={(e) => setF({ ...f, fr: e.target.value })} />
          <div className="flex gap-2">
            <input className="field h-12 min-w-0 flex-1" placeholder="Qué significa" aria-label="Significado" value={f.es} onChange={(e) => setF({ ...f, es: e.target.value })} />
            <button type="submit" className="h-big !w-auto shrink-0 px-4">
              Guardar
            </button>
          </div>
        </form>
        {mias.slice(0, 20).map((n) => (
          <div key={n.id} className="flex items-center gap-2 border-b border-line last:border-0">
            <button className="min-h-12 flex-1 py-1 text-left" onClick={() => di(n.data.text)}>
              <span className="block font-display" lang="fr">
                {n.data.text}
              </span>
              <span className="block text-[14px] text-mute">{n.data.extra}</span>
            </button>
            <Quitar what={n.data.text} onClick={() => dropNote(n.id)} />
          </div>
        ))}
      </Panel>
    ),
  }
}

// ───────── Ukelele: afinador, acordes y metrónomo ─────────
const CUERDAS: [string, number][] = [
  ['Sol', 392],
  ['Do', 261.63],
  ['Mi', 329.63],
  ['La', 440],
]
const ACORDES: Record<string, string> = { C: '0003', Am: '2000', F: '2010', G: '0232', G7: '0212', Em: '0432', Dm: '2210', D: '2220', A: '2100', A7: '0100', E7: '1202', C7: '0001', Bm: '4222', Bb: '3211' }
const rasguea = (shape: string) => {
  const c = audio()
  const t = (c?.currentTime ?? 0) + 0.02
  ;[...shape].forEach((f, i) => tono(CUERDAS[i][1] * 2 ** (Number(f) / 12), t + i * 0.045, 1.5, 0.16))
}
function Diagrama({ name, onClick }: { name: string; onClick: () => void }) {
  const s = ACORDES[name]
  return (
    <button onClick={onClick} aria-label={`Escuchar ${name}`} className="rounded-xl bg-card p-2 transition-transform active:scale-95">
      <span className="font-display text-[19px]">{name}</span>
      <svg viewBox="0 0 64 74" className="mx-auto w-full max-w-16" aria-hidden="true">
        <path d="M8 10h48" stroke="var(--ink)" strokeWidth="4" />
        {[1, 2, 3, 4].map((i) => (
          <path key={i} d={`M8 ${10 + i * 15}h48`} stroke="var(--h-line)" strokeWidth="1.5" />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${8 + i * 16} 10v60`} stroke="var(--mute)" strokeWidth="1.5" />
        ))}
        {[...s].map((f, i) => (f === '0' ? <circle key={i} cx={8 + i * 16} cy="4" r="2.6" fill="none" stroke="var(--mute)" /> : <circle key={i} cx={8 + i * 16} cy={10 + Number(f) * 15 - 7.5} r="6" fill="var(--h-fill)" />))}
      </svg>
    </button>
  )
}
export function Mastil({ hit, onHit, className = '' }: { hit?: number; onHit?: (i: number) => void; className?: string }) {
  return (
    <svg viewBox="0 0 320 120" className={className} aria-hidden={!onHit}>
      <rect x="0" y="8" width="320" height="104" rx="10" fill="var(--h-deep)" />
      {[38, 110, 174, 230, 280].map((x) => (
        <path key={x} d={`M${x} 8v104`} stroke="#f3e6d6" strokeWidth="2.5" opacity=".35" />
      ))}
      <circle cx="202" cy="60" r="5" fill="#f3e6d6" opacity=".7" />
      {CUERDAS.map(([n], i) => (
        <g key={n} role={onHit ? 'button' : undefined} tabIndex={onHit ? 0 : undefined} aria-label={onHit ? `Cuerda ${n}` : undefined} onClick={() => onHit?.(i)} onKeyDown={(e) => e.key === 'Enter' && onHit?.(i)} style={{ cursor: onHit ? 'pointer' : undefined }}>
          <rect x="0" y={8 + i * 26} width="320" height="26" fill="transparent" />
          <path d={`M38 ${21 + i * 26}h282`} stroke={hit === i ? '#ffe2a8' : '#f3e6d6'} strokeWidth={hit === i ? 4 : 2} />
          <text x="12" y={25.5 + i * 26} fontSize="13" fill="#f3e6d6">
            {n}
          </text>
        </g>
      ))}
    </svg>
  )
}
function Metronomo() {
  const [bpm, setBpm] = useState(80)
  const [on, setOn] = useState(false)
  const [beat, setBeat] = useState(0)
  const b = useRef(bpm)
  b.current = bpm
  useEffect(() => {
    if (!on) return
    const c = audio()
    if (!c) return
    let next = c.currentTime + 0.08
    let i = 0
    // Se agenda con el reloj de audio para que no se atrase
    const t = setInterval(() => {
      while (next < c.currentTime + 0.15) {
        tono(i % 4 ? 1000 : 1500, next, 0.05, 0.3, 'square')
        const n = i % 4
        setTimeout(() => setBeat(n), Math.max(0, (next - c.currentTime) * 1000))
        next += 60 / b.current
        i++
      }
    }, 40)
    return () => clearInterval(t)
  }, [on])
  return (
    <Panel title="Metrónomo" side={`${bpm} por minuto`}>
      <div className="flex justify-center gap-4 py-1" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className="size-5 rounded-full border-2 border-[var(--h-fill)]" style={{ background: on && beat === i ? 'var(--h-fill)' : undefined }} />
        ))}
      </div>
      <input type="range" min={40} max={180} step={2} value={bpm} aria-label="Velocidad" onChange={(e) => setBpm(Number(e.target.value))} />
      <Big quiet onClick={() => setOn(!on)}>
        {on ? 'Parar' : 'Marcar el tiempo'}
      </Big>
    </Panel>
  )
}
export function Ukelele({ ev, set, isToday }: P) {
  const [c, setC] = useCard('ukelele', { cancion: '', atoro: '', acordes: ['C', 'Am', 'F', 'G'] })
  const t = useTimer('ukelele')
  const [hit, setHit] = useState<number>()
  const [edit, setEdit] = useState(false)
  const listas = useNotes('ukelele', 'lista')
  return {
    hero: (
      <>
        <Mastil
          hit={hit}
          className="w-full"
          onHit={(i) => {
            setHit(i)
            tono(CUERDAS[i][1], 0, 2.6, 0.3)
            setTimeout(() => setHit(undefined), 500)
          }}
        />
        <p className="mt-1 text-center text-[14px] text-mute">Toca una cuerda para afinar de oído</p>
        <div className="mt-3">
          <Txt label="La canción que estoy sacando" value={c.cancion} placeholder="Escribe el título" onSave={(v) => setC({ cancion: v })} />
        </div>
        {t.on ? (
          <div className="mt-4 text-center">
            <Ring v={t.passed / 900} size={160}>
              <span className="font-display text-[36px] leading-none">{reloj(t.passed)}</span>
            </Ring>
            <Big
              className="mt-3"
              onClick={() => {
                set(1, { minutos: Math.max(1, Math.round(t.passed / 60)), cancion: c.cancion })
                t.stop()
              }}
            >
              Terminé de practicar
            </Big>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {isToday && <Big onClick={() => t.start(0)}>Practicar</Big>}
            <Big quiet onClick={() => set(ev ? null : 1)}>
              {ev ? 'Deshacer' : 'Ya practiqué'}
            </Big>
          </div>
        )}
        {ev && !t.on && <p className="mt-2 text-center">Práctica registrada{ev.detail?.minutos ? `, ${ev.detail.minutos} min` : ''}</p>}
      </>
    ),
    more: (
      <>
        <section className="rounded-2xl bg-[var(--h-tint)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[19px]">Acordes de la canción</h2>
            <button className="min-h-11 text-[14px] text-accent underline underline-offset-4" onClick={() => setEdit(!edit)}>
              {edit ? 'Listo' : 'Elegir'}
            </button>
          </div>
          {edit ? (
            <div className="flex flex-wrap gap-2">
              {Object.keys(ACORDES).map((a) => (
                <Pick key={a} on={c.acordes.includes(a)} onClick={() => setC({ acordes: c.acordes.includes(a) ? c.acordes.filter((x) => x !== a) : [...c.acordes, a] })}>
                  {a}
                </Pick>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 text-center">
              {c.acordes.map((a) => (
                <Diagrama key={a} name={a} onClick={() => rasguea(ACORDES[a])} />
              ))}
            </div>
          )}
        </section>
        <Metronomo />
        <Panel>
          <Txt label="Dónde me atoro" value={c.atoro} rows={2} placeholder="El cambio de F a G" onSave={(v) => setC({ atoro: v })} />
          {c.cancion && (
            <Big
              quiet
              className="mt-3"
              onClick={() => {
                addNote({ habit: 'ukelele', tag: 'lista', text: c.cancion })
                setC({ cancion: '', atoro: '' })
              }}
            >
              Ya me la sé, guardar en mi repertorio
            </Big>
          )}
          {!!listas.length && (
            <ul className="mt-3">
              {listas.map((n) => (
                <li key={n.id} className="flex items-center justify-between border-b border-line last:border-0">
                  <span className="font-display">{n.data.text}</span>
                  <Quitar what={n.data.text} onClick={() => dropNote(n.id)} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </>
    ),
  }
}

// ───────── Gastos: el ticket de la semana. Los montos viven en Buddy ─────────
const PASOS = ['Abrí Buddy', 'Capturé lo que faltaba', 'Vi en qué se fue más', 'Pensé la semana que viene'] as const
export function Ticket({ done, className = '' }: { done: string[]; className?: string }) {
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden="true">
      <path d="M10 4h80v106l-8-7-8 7-8-7-8 7-8-7-8 7-8-7-8 7-8-7-8 7z" fill="var(--card)" stroke="var(--h-ink)" strokeWidth="2.5" strokeLinejoin="round" />
      {PASOS.map((p, i) => (
        <path key={p} d={`M22 ${26 + i * 18}h${done.includes(p) ? 56 : 30}`} stroke={done.includes(p) ? 'var(--h-fill)' : 'var(--h-line)'} strokeWidth="5" strokeLinecap="round" />
      ))}
    </svg>
  )
}
export function Gastos({ d, date, ev, set }: P) {
  // Una revisión por semana: se guarda en el domingo de esa semana
  const dom = addDays(date, 6 - dow(date))
  const lun = addDays(date, -dow(date))
  const wkEv = ev ?? d.events.find((e) => e.habit === 'gastos' && e.date >= lun && e.date <= dom)
  const dia = wkEv?.date ?? date
  const [c, setC] = useCard('gastos', { semana: '', pasos: [] as string[] })
  const done = wkEv ? ((wkEv.detail?.pasos as string[]) ?? [...PASOS]) : c.semana === lun ? c.pasos : []
  const tap = (p: string) => {
    const next = done.includes(p) ? done.filter((x) => x !== p) : [...done, p]
    setC({ semana: lun, pasos: next })
    if (next.length === PASOS.length) set(1, { ...wkEv?.detail, pasos: next })
    else if (wkEv) setDay('gastos', dia, null, 'Hábitos')
  }
  const semanas = [...Array(8)].map((_, i) => addDays(lun, -7 * (7 - i)))
  return {
    hero: (
      <>
        <div className="mx-auto max-w-[300px] bg-card px-5 pt-5 pb-7" style={{ clipPath: 'polygon(0 0,100% 0,100% calc(100% - 10px),95% 100%,90% calc(100% - 10px),85% 100%,80% calc(100% - 10px),75% 100%,70% calc(100% - 10px),65% 100%,60% calc(100% - 10px),55% 100%,50% calc(100% - 10px),45% 100%,40% calc(100% - 10px),35% 100%,30% calc(100% - 10px),25% 100%,20% calc(100% - 10px),15% 100%,10% calc(100% - 10px),5% 100%,0 calc(100% - 10px))' }}>
          <p className="text-center font-display text-[22px]">Revisión de la semana</p>
          <p className="border-b border-dashed border-mute pb-3 text-center text-[14px] text-mute">
            {fecha(lun)} al {fecha(dom)}
          </p>
          {PASOS.map((p) => (
            <button key={p} aria-pressed={done.includes(p)} onClick={() => tap(p)} className="flex min-h-12 w-full items-center justify-between gap-3 border-b border-dashed border-line text-left">
              <span className={done.includes(p) ? 'text-mute' : ''}>{p}</span>
              <i className="grid size-6 shrink-0 place-items-center rounded border-2 border-[var(--h-fill)] text-[14px] text-white not-italic" style={{ background: done.includes(p) ? 'var(--h-fill)' : undefined }}>
                {done.includes(p) ? '✓' : ''}
              </i>
            </button>
          ))}
          <p className="pt-3 text-center text-[14px] text-mute">{wkEv ? 'Semana cerrada' : `${done.length} de ${PASOS.length}`}</p>
        </div>
        {!wkEv && (
          <Big className="mt-4" onClick={() => set(1, { pasos: [...PASOS] })}>
            Ya revisé todo en Buddy
          </Big>
        )}
      </>
    ),
    more: (
      <>
        {wkEv && (
          <Panel>
            <Txt
              label="El gasto que me sorprendió"
              value={(wkEv.detail?.sorpresa as string) ?? ''}
              placeholder="Uno, sin monto"
              onSave={(v) => patchDay('gastos', dia, { sorpresa: v })}
            />
          </Panel>
        )}
        <Panel title="Semanas revisadas">
          <div className="grid grid-cols-8 gap-2">
            {semanas.map((l) => {
              const on = d.events.some((e) => e.habit === 'gastos' && e.date >= l && e.date <= addDays(l, 6))
              return (
                <span key={l} className="text-center text-[12px] text-mute">
                  <Ticket done={on ? [...PASOS] : []} className="w-full" />
                  {fecha(l, { day: 'numeric' })}
                </span>
              )
            })}
          </div>
          <p className="mt-3 text-[14px] text-mute">Aquí no guardas montos. Eso vive en Buddy</p>
        </Panel>
      </>
    ),
  }
}
