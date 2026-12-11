import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDoc } from '../store'
import type { Contact, Safety, Settings } from '../types'
import { Area, Btn, Card, Page } from '../ui'

// Ayuda: herramientas para un mal rato y plan de seguridad. Siempre a un toque desde el encabezado.
// Aquí el tono es sereno: sin groserías ni chistes.

const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, '')}`

function CallList({ list }: { list: Contact[] }) {
  const filled = list.filter((c) => c.name || c.phone)
  if (!filled.length) return null
  return (
    <ul className="space-y-1.5">
      {filled.map((c, i) => (
        <li key={i}>
          {c.phone ? (
            <a href={tel(c.phone)} className="tab flex min-h-13 items-center justify-between gap-3 bg-card px-4 py-2">
              <span className="min-w-0 font-semibold break-words">{c.name || 'Sin nombre'}</span>
              <span className="shrink-0 whitespace-nowrap tabular-nums">{c.phone}</span>
            </a>
          ) : (
            <span className="tab flex min-h-13 items-center bg-card px-4 font-semibold">{c.name}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

function Emergency() {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      <a href="tel:911" className="tab flex min-h-16 flex-col justify-center bg-card px-4">
        <span className="font-display text-[30px] leading-none text-fail">911</span>
        <span className="text-[14px] text-mute">Emergencias</span>
      </a>
      <a href="tel:8009112000" className="tab flex min-h-16 flex-col justify-center bg-card px-4">
        <span className="font-display text-[22px] leading-none whitespace-nowrap text-fail">800 911 2000</span>
        <span className="text-[14px] text-mute">Línea de la Vida, 24 h</span>
      </a>
    </div>
  )
}

function Breathe() {
  const [cycle, setCycle] = useState(0) // 0 = detenido
  const [phase, setPhase] = useState<'in' | 'out'>('in')
  useEffect(() => {
    if (!cycle) return
    setPhase('in')
    const a = setTimeout(() => setPhase('out'), 4000)
    const b = setTimeout(() => setCycle((c) => (c >= 6 ? 0 : c + 1)), 10000)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [cycle])
  return (
    <div className="flex items-center gap-5">
      <div className="relative grid size-28 shrink-0 place-items-center">
        <div
          className="absolute inset-0 rounded-full border-2 border-line bg-note"
          style={cycle ? { transition: `transform ${phase === 'in' ? 4 : 6}s ease-in-out`, transform: `scale(${phase === 'in' ? 1 : 0.55})` } : { transform: 'scale(0.55)' }}
        />
      </div>
      <div>
        <p className="font-display text-[26px] leading-tight" aria-live="polite">
          {cycle ? (phase === 'in' ? 'Inhala, 4' : 'Exhala, 6') : 'Entra en 4, sale en 6'}
        </p>
        {cycle ? (
          <p className="text-[14px] text-mute">Ciclo {cycle} de 6</p>
        ) : (
          <div className="mt-2">
            <Btn onClick={() => setCycle(1)}>Empezar</Btn>
          </div>
        )}
      </div>
    </div>
  )
}

function ContactsEdit({ list, onChange }: { list: Contact[]; onChange: (l: Contact[]) => void }) {
  const rows = [...list, { name: '', phone: '' }]
  const set = (i: number, patch: Partial<Contact>) => onChange(rows.map((c, j) => (j === i ? { ...c, ...patch } : c)).filter((c) => c.name || c.phone))
  return (
    <div className="space-y-1.5">
      {rows.map((c, i) => (
        <div key={i} className="grid grid-cols-2 gap-1.5">
          <input value={c.name} onChange={(e) => set(i, { name: e.target.value })} placeholder="Nombre" aria-label="Nombre" className="field h-12" />
          <input value={c.phone} onChange={(e) => set(i, { phone: e.target.value })} placeholder="Teléfono" aria-label="Teléfono" inputMode="tel" className="field h-12 tabular-nums" />
        </div>
      ))}
    </div>
  )
}

const PLAN: { key: 'signs' | 'coping' | 'distract' | 'env' | 'reasons'; title: string; hint: string }[] = [
  { key: 'signs', title: 'Mis señales de alerta', hint: 'Pensamientos, situaciones o conductas que me avisan que voy entrando en terreno difícil.' },
  { key: 'coping', title: 'Lo que me funciona solo', hint: 'Cosas concretas que me han ayudado a bajar la intensidad.' },
  { key: 'distract', title: 'Lugares y gente que me sacan de mi cabeza', hint: 'No hace falta contarles nada.' },
  { key: 'env', title: 'Hacer mi entorno más seguro', hint: 'Qué alejo, o le pido a alguien que guarde, cuando estoy en riesgo.' },
  { key: 'reasons', title: 'Por qué vale la pena seguir', hint: 'Personas, cosas y planes que quiero estar aquí para vivir.' },
]

export default function Ayuda() {
  const [plan, set] = useDoc<Safety>('safety', 'plan')
  const [settings, setSettings] = useDoc<Settings>('settings', 'main')
  const [edit, setEdit] = useState(false)
  const [editLetter, setEditLetter] = useState(false)
  const people = [...(plan.people ?? []), ...(plan.pros ?? [])]
  const text = (v?: string) => (v?.trim() ? <p className="whitespace-pre-wrap">{v}</p> : <p className="text-mute">Sin llenar.</p>)

  return (
    <Page title="Ayuda" intro="Para un mal rato, y para cuando es más que eso. Funciona sin internet.">
      <Emergency />

      <Card title="Respira">
        <Breathe />
      </Card>

      <Card title="Tu carta" hint="Escrita por ti en un día bueno, para un día pesado.">
        {editLetter ? (
          <div className="space-y-3">
            <Area label="Carta" rows={7} value={settings.letter} onChange={(v) => setSettings({ letter: v })} placeholder="Chema, si estás leyendo esto es porque hoy pesa. Acuérdate de…" />
            <Btn onClick={() => setEditLetter(false)}>Guardar</Btn>
          </div>
        ) : settings.letter?.trim() ? (
          <>
            <p className="font-display text-[22px] leading-snug whitespace-pre-wrap">{settings.letter}</p>
            <button onClick={() => setEditLetter(true)} className="mt-3 min-h-11 text-[15px] text-mute underline underline-offset-4">
              Editar carta
            </button>
          </>
        ) : (
          <Btn kind="plain" onClick={() => setEditLetter(true)}>
            Escribir mi carta
          </Btn>
        )}
      </Card>

      <Card title="A quién llamar" hint="«No estoy bien» basta.">
        {people.some((c) => c.name || c.phone) ? <CallList list={people} /> : <p className="text-mute">Agrégalos abajo, en tu plan.</p>}
      </Card>

      <div className="flex items-center justify-between gap-3 pt-4">
        <h2 className="font-display text-[30px]">Plan de seguridad</h2>
        <Btn kind={edit ? 'strong' : 'plain'} onClick={() => setEdit(!edit)}>
          {edit ? 'Listo' : 'Editar'}
        </Btn>
      </div>
      <p className="-mt-2 text-[15px] text-mute">Llénalo en calma, de preferencia con tu psicóloga. No sustituye a una profesional.</p>
      {PLAN.slice(0, 3).map((s) => (
        <Card key={s.key} title={s.title} hint={s.hint}>
          {edit ? <Area label={s.title} value={plan[s.key]} onChange={(v) => set({ [s.key]: v })} rows={3} /> : text(plan[s.key])}
        </Card>
      ))}
      <Card title="Personas a quienes puedo pedir ayuda">
        {edit ? <ContactsEdit list={plan.people ?? []} onChange={(l) => set({ people: l })} /> : plan.people?.length ? <CallList list={plan.people} /> : text()}
      </Card>
      <Card title="Profesionales y servicios">
        {edit ? <ContactsEdit list={plan.pros ?? []} onChange={(l) => set({ pros: l })} /> : plan.pros?.length ? <CallList list={plan.pros} /> : text()}
      </Card>
      {PLAN.slice(3).map((s) => (
        <Card key={s.key} title={s.title} hint={s.hint}>
          {edit ? <Area label={s.title} value={plan[s.key]} onChange={(v) => set({ [s.key]: v })} rows={3} /> : text(plan[s.key])}
        </Card>
      ))}
    </Page>
  )
}

/** A esta pantalla lleva el «sí» del check-in. Interrumpe todo lo demás. */
export function Ahora() {
  const [plan] = useDoc<Safety>('safety', 'plan')
  return (
    <Page title="Primero, tu seguridad" intro="Gracias por decirlo. Hoy no tienes que resolver nada más; solo estos pasos, en orden.">
      <Emergency />
      <Card title="1. No te quedes solo">
        <p>Ve a donde haya alguien, o llama a una persona de confianza y dile que no estás bien.</p>
        <div className="mt-3">
          <CallList list={plan.people ?? []} />
        </div>
      </Card>
      <Card title="2. Pon distancia">
        <p>Aleja de ti, o pide a alguien que guarde, cualquier cosa con la que pudieras hacerte daño.</p>
        {plan.env?.trim() && <p className="mt-2 whitespace-pre-wrap text-mute">{plan.env}</p>}
      </Card>
      <Card title="3. Habla con quien pueda ayudarte ahora">
        <p>Tu psicóloga, la Línea de la Vida o el 911. Atienden a cualquier hora.</p>
        <div className="mt-3">
          <CallList list={plan.pros ?? []} />
        </div>
      </Card>
      <Link to="/ayuda" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
        Ver mi plan completo
      </Link>
    </Page>
  )
}
