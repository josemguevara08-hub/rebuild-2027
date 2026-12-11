// Almacén local-primero.
// Todo se guarda en este dispositivo (localStorage) y, si hay sesión de Supabase, se sincroniza.
// Así la app funciona sin conexión y sin cuenta, y Seguridad siempre está disponible.
import { useMemo, useSyncExternalStore } from 'react'
import { supabase } from './supabase'

export type Row<T = unknown> = { kind: string; id: string; data: T; deleted: boolean; updated_at: string }
export type SyncStatus = 'local' | 'syncing' | 'ok' | 'error'
type State = { rows: Record<string, Row>; dirty: string[]; status: SyncStatus }

const KEY = 'rebuild.v1'
const k = (kind: string, id: string) => `${kind}/${id}`

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      return { rows: s.rows ?? {}, dirty: s.dirty ?? [], status: 'local' }
    }
  } catch {
    /* almacenamiento no disponible: se trabaja en memoria */
  }
  return { rows: {}, dirty: [], status: 'local' }
}

let state: State = load()
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const snapshot = () => state

function commit(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify({ rows: state.rows, dirty: state.dirty }))
  } catch {
    /* sin espacio o bloqueado */
  }
  listeners.forEach((l) => l())
}

function write(kind: string, id: string, data: unknown, deleted: boolean) {
  const key = k(kind, id)
  const row: Row = { kind, id, data, deleted, updated_at: new Date().toISOString() }
  commit({
    ...state,
    rows: { ...state.rows, [key]: row },
    dirty: state.dirty.includes(key) ? state.dirty : [...state.dirty, key],
  })
  scheduleSync()
}

export const put = (kind: string, id: string, data: unknown) => write(kind, id, data, false)
/** Varias escrituras en un solo guardado (migración, valores por defecto). */
export function putMany(items: { kind: string; id: string; data: unknown }[]) {
  if (!items.length) return
  const now = new Date().toISOString()
  const rows = { ...state.rows }
  const dirty = new Set(state.dirty)
  for (const it of items) {
    const key = k(it.kind, it.id)
    rows[key] = { kind: it.kind, id: it.id, data: it.data, deleted: false, updated_at: now }
    dirty.add(key)
  }
  commit({ ...state, rows, dirty: [...dirty] })
  scheduleSync()
}
export const allRows = () => Object.values(state.rows)
export const has = (kind: string, id: string) => !!state.rows[k(kind, id)]
/** Todo el almacén, para calcular métricas. Cambia de identidad solo cuando cambia algo. */
export const useStore = () => useSyncExternalStore(subscribe, snapshot).rows
export const remove = (kind: string, id: string) => write(kind, id, {}, true)
export const read = <T,>(kind: string, id: string): T | undefined => {
  const r = state.rows[k(kind, id)]
  return r && !r.deleted ? (r.data as T) : undefined
}

export function useRows<T>(kind: string): Row<T>[] {
  const s = useSyncExternalStore(subscribe, snapshot)
  return useMemo(() => Object.values(s.rows).filter((r) => r.kind === kind && !r.deleted) as Row<T>[], [s.rows, kind])
}

/** Documento único (p. ej. el registro de un día). Devuelve los datos y una función para fusionar cambios. */
export function useDoc<T extends object>(kind: string, id: string): [Partial<T>, (patch: Partial<T>) => void] {
  const s = useSyncExternalStore(subscribe, snapshot)
  const row = s.rows[k(kind, id)]
  const data = (row && !row.deleted ? row.data : {}) as Partial<T>
  return [data, (patch) => put(kind, id, { ...(read<T>(kind, id) ?? {}), ...patch })]
}

export const useSyncStatus = () => useSyncExternalStore(subscribe, snapshot).status

// ---------- Exportar / importar / borrar ----------

export const exportAll = () =>
  JSON.stringify({ app: 'rebuild-2027', exported_at: new Date().toISOString(), rows: Object.values(state.rows) }, null, 2)

export function importAll(json: string): number {
  const parsed = JSON.parse(json)
  const incoming: Row[] = Array.isArray(parsed) ? parsed : parsed.rows
  if (!Array.isArray(incoming)) throw new Error('Archivo no reconocido')
  const rows = { ...state.rows }
  const dirty = new Set(state.dirty)
  let n = 0
  for (const r of incoming) {
    if (!r || typeof r.kind !== 'string' || typeof r.id !== 'string') continue
    const key = k(r.kind, r.id)
    const local = rows[key]
    if (!local || (r.updated_at ?? '') > local.updated_at) {
      rows[key] = { kind: r.kind, id: r.id, data: r.data ?? {}, deleted: !!r.deleted, updated_at: r.updated_at ?? new Date().toISOString() }
      dirty.add(key)
      n++
    }
  }
  commit({ ...state, rows, dirty: [...dirty] })
  scheduleSync()
  return n
}

export function clearLocal() {
  commit({ rows: {}, dirty: [], status: 'local' })
}

// ---------- Sincronización con Supabase (gana la última escritura) ----------

let timer: ReturnType<typeof setTimeout> | undefined
let running = false
export function scheduleSync() {
  clearTimeout(timer)
  timer = setTimeout(() => void sync(), 1500)
}

export async function sync() {
  if (!supabase || running) return
  const { data } = await supabase.auth.getSession()
  const session = data.session
  if (!session) {
    if (state.status !== 'local') commit({ ...state, status: 'local' })
    return
  }
  running = true
  commit({ ...state, status: 'syncing' })
  try {
    const remote: Row[] = []
    for (let from = 0; ; from += 1000) {
      const { data: page, error } = await supabase
        .from('entries')
        .select('kind,id,data,deleted,updated_at')
        .order('kind')
        .order('id')
        .range(from, from + 999)
      if (error) throw error
      remote.push(...(page as Row[]))
      if (!page || page.length < 1000) break
    }
    const rows = { ...state.rows }
    const dirty = new Set(state.dirty)
    for (const r of remote) {
      const key = k(r.kind, r.id)
      const local = rows[key]
      if (!local || new Date(r.updated_at) > new Date(local.updated_at)) {
        rows[key] = r
        dirty.delete(key)
      }
    }
    commit({ ...state, rows, dirty: [...dirty] })

    const pending = state.dirty.map((key) => state.rows[key]).filter(Boolean)
    if (pending.length) {
      const { error } = await supabase.from('entries').upsert(pending.map((r) => ({ ...r, user_id: session.user.id })))
      if (error) throw error
      const pushed = new Map(pending.map((r) => [k(r.kind, r.id), r.updated_at]))
      commit({ ...state, dirty: state.dirty.filter((key) => state.rows[key]?.updated_at !== pushed.get(key)) })
    }
    commit({ ...state, status: 'ok' })
  } catch (e) {
    console.warn('sync', e)
    commit({ ...state, status: 'error' })
  } finally {
    running = false
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void sync())
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void sync())
  supabase?.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') setTimeout(() => void sync(), 0)
    if (event === 'SIGNED_OUT') commit({ ...state, status: 'local' })
  })
}
