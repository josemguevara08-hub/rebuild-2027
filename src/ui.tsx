import { useId, type ReactNode } from 'react'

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
  const bg = tone === 'alert' ? 'bg-[color-mix(in_oklab,var(--alert)_18%,var(--card))]' : tone === 'sun' ? 'bg-soft' : tone === 'gum' ? 'bg-[color-mix(in_oklab,var(--gum)_22%,var(--card))]' : ''
  return (
    <section id={id} className={`toon p-5 ${bg}`}>
      {title && <h2 className="font-display text-[22px] leading-tight tracking-wide">{title}</h2>}
      {hint && <p className="mt-1 text-[15px] text-mute">{hint}</p>}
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
    pop: 'bg-pop text-[var(--on-pop)]',
    sun: 'bg-sun text-[#2d1f47]',
    gum: 'bg-gum text-[#2d1f47]',
    plain: 'bg-card text-ink',
    alert: 'bg-card text-alert',
  }[kind]
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`toon-sm press inline-flex min-h-12 items-center justify-center px-5 text-[16px] font-semibold disabled:opacity-40 ${styles} ${full ? 'w-full' : ''}`}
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
  const onBg = { grass: 'bg-grass text-[#13240e]', sun: 'bg-sun text-[#2d1f47]', gum: 'bg-gum text-[#2d1f47]', alert: 'bg-alert text-white' }[color]
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={`toon-sm press min-h-12 px-3 text-[15px] font-semibold ${on ? onBg : 'bg-card text-ink'}`}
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
      className={`min-h-10 rounded-full border-[2.5px] border-line px-3.5 text-[14px] font-medium ${on ? 'bg-sun text-[#2d1f47]' : 'bg-card text-ink'}`}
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
      <label htmlFor={id} className="text-[15px] font-semibold">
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
        {kicker && <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-mute">{kicker}</p>}
        <h1 className="font-display text-[34px] leading-[1.05] tracking-wide">{title}</h1>
      </header>
      {children}
    </div>
  )
}
