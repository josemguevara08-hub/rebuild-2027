// Aviso breve con opción de deshacer, compartido por todas las pantallas.
import { useSyncExternalStore } from 'react'

type T = { text: string; undo?: () => void; n: number } | null
let t: T = null
const ls = new Set<() => void>()
let timer: ReturnType<typeof setTimeout> | undefined
export function toast(text: string, undo?: () => void) {
  t = { text, undo, n: (t?.n ?? 0) + 1 }
  ls.forEach((l) => l())
  clearTimeout(timer)
  timer = setTimeout(() => {
    t = null
    ls.forEach((l) => l())
  }, 3200)
}
export const dismiss = () => {
  t = null
  ls.forEach((l) => l())
}
export const useToast = () =>
  useSyncExternalStore(
    (l) => {
      ls.add(l)
      return () => ls.delete(l)
    },
    () => t,
  )
