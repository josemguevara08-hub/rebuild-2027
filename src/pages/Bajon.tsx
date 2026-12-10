import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Kiara from '../Kiara'
import { useDoc } from '../store'
import type { Contact, Safety, Settings } from '../types'
import { Area, Btn, Card, Page } from '../ui'

/** Modo calma mientras la pantalla está abierta. Aquí no hay groserías ni chistes. */
export function useCalm() {
  useEffect(() => {
    document.documentElement.dataset.calm = ''
    return () => {
      delete document.documentElement.dataset.calm
    }
  }, [])
}

const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, '')}`

export function CallList({ list }: { list: Contact[] }) {
  const filled = list.filter((c) => c.name || c.phone)
  if (!filled.length) return null
  return (
    <ul className="space-y-2">
      {filled.map((c, i) => (
        <li key={i}>
          {c.phone ? (
            <a href={tel(c.phone)} className="toon-sm press flex min-h-13 items-center justify-between gap-3 [--fill:var(--card)] px-4 py-2">
              <span className="min-w-0 font-display break-words">{c.name || 'Sin nombre'}</span>
              <span className="shrink-0 whitespace-nowrap tabular-nums text-pop">{c.phone}</span>
            </a>
          ) : (
            <span className="toon-sm flex min-h-13 items-center [--fill:var(--card)] px-4 font-display">{c.name}</span>
          )}
        </li>
      ))}
    </ul>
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
    <div className="flex flex-col items-center gap-4">
      <div className="relative grid size-48 place-items-center">
        <div
          className="absolute inset-0 rounded-full border-[3px] border-line bg-[color-mix(in_oklab,var(--pop)_35%,var(--card))]"
          style={
            cycle
              ? { transition: `transform ${phase === 'in' ? 4 : 6}s ease-in-out`, transform: `scale(${phase === 'in' ? 1 : 0.55})` }
              : { transform: 'scale(0.55)' }
          }
        />
        <p className="relative text-center text-[18px] font-display" aria-live="polite">
          {cycle ? (phase === 'in' ? 'Inhala… 4' : 'Exhala… 6') : 'Listo cuando tú'}
        </p>
      </div>
      {cycle ? (
        <p className="text-[16px] text-mute">Ciclo {cycle} de 6</p>
      ) : (
        <Btn onClick={() => setCycle(1)}>Empezar a respirar</Btn>
      )}
    </div>
  )
}

export default function Bajon() {
  useCalm()
  const [settings, setSettings] = useDoc<Settings>('settings', 'main')
  const [plan] = useDoc<Safety>('safety', 'plan')
  const [edit, setEdit] = useState(false)
  const people = [...(plan.people ?? []), ...(plan.pros ?? [])]

  return (
    <Page kicker="Modo bajón" title="Aquí estoy contigo">
      <div className="flex items-center gap-3">
        <Kiara mood="tranqui" size={84} className="shrink-0 text-ink" />
        <p className="text-[19px] leading-snug">Esto que sientes es pesado, y no tienes que resolver nada ahorita. Solo lo que sigue, en orden.</p>
      </div>

      <Card title="1. Respira conmigo" hint="Entra en 4, sale en 6. Seis veces.">
        <Breathe />
      </Card>

      <Card title="2. Lo que te dejaste escrito" hint="Una carta de tu yo de un día bueno, para este momento.">
        {edit ? (
          <div className="space-y-3">
            <Area label="Mi carta" rows={8} value={settings.letter} onChange={(v) => setSettings({ letter: v })} placeholder="Chema, si estás leyendo esto es porque hoy pesa. Acuérdate de…" />
            <Btn onClick={() => setEdit(false)}>Guardar</Btn>
          </div>
        ) : settings.letter?.trim() ? (
          <>
            <p className="whitespace-pre-wrap text-[19px] leading-relaxed">{settings.letter}</p>
            <button onClick={() => setEdit(true)} className="mt-3 min-h-11 text-[16px] text-mute underline underline-offset-4">
              Editar carta
            </button>
          </>
        ) : (
          <>
            <p>Todavía no la escribes. Hazlo un día que estés bien: qué quieres que te diga tu yo de un día bueno cuando todo pese.</p>
            <div className="mt-3">
              <Btn kind="plain" onClick={() => setEdit(true)}>
                Escribirla ahora
              </Btn>
            </div>
          </>
        )}
      </Card>

      <Card title="3. Habla con alguien" hint="No tienes que explicar nada. «No estoy bien» basta.">
        {people.some((c) => c.name || c.phone) ? (
          <CallList list={people} />
        ) : (
          <p>
            Aún no tienes a quién llamar aquí.{' '}
            <Link to="/seguridad" className="font-display underline underline-offset-4">
              Agrégalos en tu plan de seguridad
            </Link>
            .
          </p>
        )}
      </Card>

      <Card tone="alert" title="¿Es más que un bajón?">
        <p>Si aparecen pensamientos de hacerte daño, no te quedes solo con ellos.</p>
        <div className="mt-3 grid gap-2">
          <Link to="/seguridad/ahora" className="toon-sm press flex min-h-13 items-center justify-center [--fill:var(--card)] px-4 font-display text-alert">
            Ir a mi plan de seguridad
          </Link>
          <a href="tel:8009112000" className="toon-sm press flex min-h-13 items-center justify-between [--fill:var(--card)] px-4">
            <span className="font-display">Línea de la Vida · 24 h</span>
            <span className="tabular-nums text-alert">800 911 2000</span>
          </a>
        </div>
      </Card>
    </Page>
  )
}
