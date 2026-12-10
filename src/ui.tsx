import { useId, type ReactNode } from 'react'
import type React from 'react'

export function Card({
  title,
  hint,
  children,
  tone,
  id,
}: {
  title?: ReactNode
  hint?: string
  children: ReactNode
  tone?: 'alert' | 'sun' | 'gum'
  id?: string
}) {
  const fill =
    tone === 'alert'
      ? 'color-mix(in oklab, var(--alert) 18%, var(--card))'
      : tone === 'sun'
        ? 'var(--soft)'
        : tone === 'gum'
          ? 'color-mix(in oklab, var(--gum) 24%, var(--card))'
          : undefined
  return (
    <section id={id} className="toon p-5" style={fill ? ({ '--fill': fill } as React.CSSProperties) : undefined}>
      {title && <h2 className="font-display text-[27px] leading-[1.1]">{title}</h2>}
      {hint && <p className="mt-1 text-[17px] text-mute">{hint}</p>}
      <div className={title || hint ? 'mt-4' : ''}>{children}</div>
    </section>
  )
}

export function Btn({
  children,
  onClick,
  kind = 'pop',
  type = 'button',
  disabled,
  full,
}: {
  children: ReactNode
  onClick?: () => void
  kind?: 'pop' | 'sun' | 'gum' | 'plain' | 'alert'
  type?: 'button' | 'submit'
  disabled?: boolean
  full?: boolean
}) {
  const styles = {
    pop: '[--fill:var(--pop)] text-[var(--on-pop)]',
    sun: '[--fill:var(--sun)] text-[#1d1530]',
    gum: '[--fill:var(--gum)] text-[#1d1530]',
    plain: '[--fill:var(--card)] text-ink',
    alert: '[--fill:var(--card)] text-alert',
  }[kind]
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`toon-sm press inline-flex min-h-12 items-center justify-center px-5 text-[18px] font-display disabled:opacity-40 ${styles} ${full ? 'w-full' : ''}`}
    >
      {children}
    </button>
  )
}

/** Botón que se queda prendido. */
export function Toggle({
  on,
  onClick,
  children,
  color = 'grass',
  label,
}: {
  on: boolean
  onClick: () => void
  children: ReactNode
  color?: 'grass' | 'sun' | 'gum' | 'alert'
  label?: string
}) {
  const onBg = { grass: '[--fill:var(--grass)] text-[#13240e]', sun: '[--fill:var(--sun)] text-[#1d1530]', gum: '[--fill:var(--gum)] text-[#1d1530]', alert: '[--fill:var(--alert)] text-white' }[color]
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={`toon-sm press min-h-12 px-3 text-[17px] font-display ${on ? onBg : '[--fill:var(--card)] text-ink'}`}
    >
      {children}
    </button>
  )
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`sketch min-h-10 px-3.5 text-[17px] ${on ? 'bg-sun text-[#1d1530] -rotate-1' : 'bg-card text-ink'}`}
    >
      {children}
    </button>
  )
}

export function Area({
  label,
  value,
  onChange,
  rows = 2,
  placeholder,
}: {
  label: string
  value?: string
  onChange: (v: string) => void
  rows?: number
  placeholder?: string
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="text-[17px] font-display">
        {label}
      </label>
      <textarea id={id} rows={rows} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="field mt-1.5 resize-y" />
    </div>
  )
}

export function Page({ kicker, title, children }: { kicker?: string; title: string; children: ReactNode }) {
  return (
    <div className="space-y-5">
      <header className="pt-1">
        {kicker && <p className="ribbon mb-2 ml-3">{kicker}</p>}
        <h1 className="font-display text-[42px] leading-[1.02]">{title}</h1>
      </header>
      {children}
    </div>
  )
}
