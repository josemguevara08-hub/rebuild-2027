import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { clearLocal, exportAll, importAll, sync, useDoc, useSyncStatus } from '../store'
import { supabase } from '../supabase'
import { DEFAULT_ARRIVAL, type Settings } from '../types'
import { Btn, Card, Page, Toggle } from '../ui'
import { usePrefs } from '../App'
import { useData } from '../data'
import { today } from '../util'

function Cuenta() {
  const [session, setSession] = useState<Session | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const status = useSyncStatus()

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase)
    return (
      <Card title="Cuenta y respaldo">
        <p>Modo local: tus datos viven solo en este dispositivo.</p>
      </Card>
    )

  const run = async (mode: 'in' | 'up') => {
    setBusy(true)
    setMsg('')
    const { error } = mode === 'in' ? await supabase!.auth.signInWithPassword({ email, password }) : await supabase!.auth.signUp({ email, password })
    setBusy(false)
    if (error) setMsg(error.message)
    else if (mode === 'up') setMsg('Cuenta creada. Abre el correo de confirmación; aunque la página a la que te mande no cargue, la cuenta queda confirmada. Luego entra aquí.')
  }

  if (session)
    return (
      <Card title="Cuenta y respaldo">
        <p className="break-all">{session.user.email}</p>
        <p className="mt-1 text-[17px] text-mute">
          {{ local: 'Sin sincronizar todavía.', syncing: 'Sincronizando…', ok: 'Todo respaldado.', error: 'No se pudo sincronizar. Se reintenta al volver la conexión.' }[status]}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn kind="plain" onClick={() => void sync()}>
            Sincronizar ahora
          </Btn>
          <Btn kind="plain" onClick={() => void supabase!.auth.signOut()}>
            Cerrar sesión
          </Btn>
        </div>
      </Card>
    )

  return (
    <Card title="Cuenta y respaldo" hint="Con cuenta, tus datos se respaldan y se ven en todos tus dispositivos.">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void run('in')
        }}
        className="space-y-2"
      >
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo" aria-label="Correo" className="field h-12" />
        <input type="password" required minLength={8} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña" aria-label="Contraseña" className="field h-12" />
        <div className="flex flex-wrap gap-2 pt-1">
          <Btn type="submit" disabled={busy}>
            Entrar
          </Btn>
          <Btn kind="plain" disabled={busy || !email || password.length < 8} onClick={() => void run('up')}>
            Crear cuenta
          </Btn>
        </div>
        {msg && (
          <p role="status" className="text-[17px]">
            {msg}
          </p>
        )}
      </form>
    </Card>
  )
}

function TherapyTips({ list, onChange }: { list: string[]; onChange: (l: string[]) => void }) {
  const [text, setText] = useState('')
  return (
    <Card title="Tips de terapia" hint="Lo que te deje cada sesión. Se quedan aquí, privados.">
      <ul className="space-y-2">
        {list.map((t, i) => (
          <li key={i} className="flex items-start gap-2">
            <p className="flex-1 pt-2">{t}</p>
            <button aria-label={`Quitar: ${t}`} onClick={() => onChange(list.filter((_, j) => j !== i))} className="size-11 shrink-0 text-[22px] text-mute">
              ×
            </button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) onChange([...list, text.trim()])
          setText('')
        }}
        className="mt-3 flex gap-2"
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Agregar un tip…" aria-label="Nuevo tip de terapia" className="field h-12" />
        <Btn type="submit" disabled={!text.trim()}>
          +
        </Btn>
      </form>
    </Card>
  )
}

function Apariencia() {
  const [prefs, setPrefs] = usePrefs()
  const [bottle, setBottle] = useState(String(prefs.bottle))
  return (
    <Card title="Cómo se siente la app">
      <div className="flex flex-wrap gap-2">
        <Toggle on={prefs.motion} onClick={() => setPrefs({ motion: !prefs.motion })} label="Kiara animada">
          {prefs.motion ? 'Kiara se mueve' : 'Kiara quieta'}
        </Toggle>
        <Toggle on={prefs.sonido} onClick={() => setPrefs({ sonido: !prefs.sonido })} label="Sonido al cumplir">
          {prefs.sonido ? 'Con sonido' : 'Sin sonido'}
        </Toggle>
      </div>
      <p className="mt-2 text-[15px] text-mute">Si tu iPhone tiene activado «Reducir movimiento», todo queda quieto de todos modos</p>
      <label className="mt-4 block">
        <span className="text-[15px] text-mute">Tu botella, en ml</span>
        <input
          inputMode="numeric"
          value={bottle}
          onChange={(e) => setBottle(e.target.value.replace(/\D/g, ''))}
          onBlur={() => {
            const n = Number(bottle)
            if (n >= 100 && n <= 3000) setPrefs({ bottle: n })
            else setBottle(String(prefs.bottle))
          }}
          className="field mt-1 h-12 w-32"
        />
      </label>
    </Card>
  )
}

const PRIVATE = ['Terapia', 'Diario', 'Camila', 'Mi decisión', 'Tu carta', 'Plan de seguridad']

function Claude() {
  const [prefs, setPrefs] = usePrefs()
  const d = useData()
  const open = Object.entries(d.habits)
    .filter(([id]) => !['terapia', 'diario', 'camila', 'decision'].includes(id))
    .sort(([, a], [, b]) => a.order - b.order)
  return (
    <Card title="Lo que Claude puede ver" hint="Solo conteos de los hábitos que marques. Nunca texto libre.">
      <div className="flex flex-wrap gap-2">
        {open.map(([id, h]) => (
          <Toggle key={id} on={!!prefs.claude[id]} onClick={() => setPrefs({ claude: { ...prefs.claude, [id]: !prefs.claude[id] } })}>
            {h.name}
          </Toggle>
        ))}
      </div>
      <p className="mt-3 text-[15px] text-mute">Fuera por defecto: {PRIVATE.join(', ')}</p>
      <p className="mt-1 text-[15px] text-mute">La conversación con Claude llega en una etapa posterior. Hoy nada sale de tu teléfono hacia Claude</p>
    </Card>
  )
}

export default function Ajustes() {
  const [settings, set] = useDoc<Settings>('settings', 'main')
  const [msg, setMsg] = useState('')
  const [confirm, setConfirm] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportAll()], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `rebuild-2027-${today()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <Page title="Ajustes">
      <Cuenta />
      <Apariencia />
      <Claude />

      <Card title="Pasos al llegar a casa" hint="Uno por línea. Tres es el número correcto.">
        <textarea
          rows={3}
          aria-label="Pasos al llegar a casa"
          defaultValue={(settings.arrivalSteps?.length ? settings.arrivalSteps : DEFAULT_ARRIVAL).join('\n')}
          onBlur={(e) => set({ arrivalSteps: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean) })}
          className="field resize-y"
        />
      </Card>

      <TherapyTips list={settings.therapyTips ?? []} onChange={(l) => set({ therapyTips: l })} />

      <Card title="Carta de tu yo bueno">
        <p>{settings.letter?.trim() ? 'Ya la tienes escrita.' : 'Aún no la escribes.'}</p>
        <Link to="/ayuda" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Verla o editarla en Ayuda
        </Link>
      </Card>

      <Card title="Tus datos" hint="Son tuyos. Descarga una copia cuando quieras y guárdala en un lugar privado.">
        <div className="flex flex-wrap gap-2">
          <Btn onClick={download}>Exportar copia</Btn>
          <Btn kind="plain" onClick={() => file.current?.click()}>
            Importar copia o plan
          </Btn>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              try {
                setMsg(`Importación lista: ${importAll(await f.text())} registros nuevos o actualizados.`)
              } catch {
                setMsg('No pude leer ese archivo.')
              }
              e.target.value = ''
            }}
          />
        </div>
        {msg && (
          <p role="status" className="mt-3 text-[17px]">
            {msg}
          </p>
        )}
        <div className="mt-5 border-t-[2.5px] border-dashed border-line/30 pt-4">
          <p className="text-[16px] text-mute">Borrar los datos de este dispositivo no borra lo respaldado en tu cuenta. Sin cuenta, se pierden: exporta antes.</p>
          <div className="mt-3">
            {confirm ? (
              <Btn
                kind="fail"
                onClick={() => {
                  clearLocal()
                  setConfirm(false)
                  setMsg('Datos de este dispositivo borrados.')
                }}
              >
                Sí, borrar de este dispositivo
              </Btn>
            ) : (
              <Btn kind="plain" onClick={() => setConfirm(true)}>
                Borrar datos de este dispositivo
              </Btn>
            )}
          </div>
        </div>
      </Card>
    </Page>
  )
}
