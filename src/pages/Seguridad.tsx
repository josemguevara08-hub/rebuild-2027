import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDoc } from '../store'
import type { Contact, Safety } from '../types'
import { Area, Btn, Card, Page } from '../ui'
import { CallList, useCalm } from './Bajon'

function Emergency() {
  return (
    <Card tone="alert" title="Si estás en peligro ahora">
      <div className="grid gap-2">
        <a href="tel:911" className="toon-sm press flex min-h-14 items-center justify-between [--fill:var(--card)] px-4">
          <span className="font-display">Emergencias</span>
          <span className="font-display text-[26px] text-alert">911</span>
        </a>
        <a href="tel:8009112000" className="toon-sm press flex min-h-14 items-center justify-between gap-2 [--fill:var(--card)] px-4">
          <span className="font-display">Línea de la Vida · 24 h</span>
          <span className="shrink-0 font-display text-[20px] whitespace-nowrap text-alert">800 911 2000</span>
        </a>
      </div>
    </Card>
  )
}

function ContactsEdit({ list, onChange }: { list: Contact[]; onChange: (l: Contact[]) => void }) {
  const rows = [...list, { name: '', phone: '' }]
  const set = (i: number, patch: Partial<Contact>) => onChange(rows.map((c, j) => (j === i ? { ...c, ...patch } : c)).filter((c) => c.name || c.phone))
  return (
    <div className="space-y-2">
      {rows.map((c, i) => (
        <div key={i} className="grid grid-cols-2 gap-2">
          <input value={c.name} onChange={(e) => set(i, { name: e.target.value })} placeholder="Nombre" aria-label="Nombre" className="field h-12" />
          <input value={c.phone} onChange={(e) => set(i, { phone: e.target.value })} placeholder="Teléfono" aria-label="Teléfono" inputMode="tel" className="field h-12 tabular-nums" />
        </div>
      ))}
    </div>
  )
}

const SECTIONS: { key: 'signs' | 'coping' | 'distract' | 'env' | 'reasons'; title: string; hint: string }[] = [
  { key: 'signs', title: '1. Mis señales de alerta', hint: 'Pensamientos, situaciones o conductas que me avisan que estoy entrando en terreno difícil.' },
  { key: 'coping', title: '2. Lo que puedo hacer yo solo', hint: 'Cosas concretas que me han ayudado a bajar la intensidad.' },
  { key: 'distract', title: '3. Lugares y personas que me sacan de mi cabeza', hint: 'No hace falta contarles nada: basta con estar acompañado.' },
  { key: 'env', title: '6. Hacer mi entorno más seguro', hint: 'Qué alejo, o le pido a alguien que guarde, cuando estoy en riesgo.' },
  { key: 'reasons', title: '7. Por qué vale la pena seguir', hint: 'Personas, cosas y planes que quiero estar aquí para vivir.' },
]

export default function Seguridad() {
  useCalm()
  const [plan, set] = useDoc<Safety>('safety', 'plan')
  const [edit, setEdit] = useState(false)
  const text = (v?: string) => (v?.trim() ? <p className="whitespace-pre-wrap">{v}</p> : <p className="text-mute">Aún sin llenar.</p>)
  const section = (s: (typeof SECTIONS)[number]) => (
    <Card key={s.key} title={s.title} hint={s.hint}>
      {edit ? <Area label={s.title} value={plan[s.key]} onChange={(v) => set({ [s.key]: v })} rows={4} /> : text(plan[s.key])}
    </Card>
  )

  return (
    <Page kicker="Siempre a la mano" title="Mi plan de seguridad">
      <Emergency />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-[17px] text-mute">Llénalo en calma, de preferencia con tu psicóloga. Esta app guarda tu plan; no sustituye a una profesional.</p>
        <Btn kind={edit ? 'pop' : 'plain'} onClick={() => setEdit(!edit)}>
          {edit ? 'Listo' : 'Editar plan'}
        </Btn>
      </div>
      {SECTIONS.slice(0, 3).map(section)}
      <Card title="4. Personas a quienes puedo pedir ayuda" hint="Gente a la que sí puedo decirle «no estoy bien».">
        {edit ? <ContactsEdit list={plan.people ?? []} onChange={(l) => set({ people: l })} /> : plan.people?.length ? <CallList list={plan.people} /> : text()}
      </Card>
      <Card title="5. Profesionales y servicios" hint="Mi psicóloga, mi médico, una clínica cercana.">
        {edit ? <ContactsEdit list={plan.pros ?? []} onChange={(l) => set({ pros: l })} /> : plan.pros?.length ? <CallList list={plan.pros} /> : text()}
      </Card>
      {SECTIONS.slice(3).map(section)}
    </Page>
  )
}

/** A esta pantalla lleva el «sí» del check-in. Interrumpe todo lo demás. */
export function Ahora() {
  useCalm()
  const [plan] = useDoc<Safety>('safety', 'plan')
  return (
    <Page kicker="Lo demás puede esperar" title="Primero, tu seguridad">
      <p className="text-[19px]">Gracias por decirlo. Tener estos pensamientos no es un fracaso, y hoy no tienes que resolver nada más. Solo estos pasos, en orden.</p>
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
      <Card title="3. Habla con alguien que pueda ayudarte ahora">
        <p>Tu psicóloga, la Línea de la Vida o el 911. Atienden a cualquier hora.</p>
        <div className="mt-3">
          <CallList list={plan.pros ?? []} />
        </div>
      </Card>
      <Emergency />
      <Link to="/seguridad" className="inline-flex min-h-11 items-center font-display underline underline-offset-4">
        Ver mi plan completo
      </Link>
    </Page>
  )
}
