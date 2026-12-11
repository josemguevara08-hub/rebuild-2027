import { useId, type ReactNode } from 'react'

export function Card({ title, hint, children, tone, id }: { title?: ReactNode; hint?: string; children: ReactNode; tone?: 'note' | 'fail'; id?: string }) {
  const bg = tone === 'note' ? 'bg-note' : tone === 'fail' ? 'bg-[color-mix(in_oklab,var(--fail)_14%,var(--card))]' : ''
  return (
    <section id={id} className={`sheet p-5 ${bg}`}>
      {title && <h2 className="font-display text-[26px] leading-[1.1]">{title}</h2>}
      {hint && <p className="mt-1 text-[15px] text-mute">{hint}</p>}
      <div className={title || hint ? 'mt-4' : ''}>{children}</div>
    </section>
  )
}

export function Btn({
  children,
  onClick,
  kind = 'strong',
  type = 'button',
  disabled,
}: {
  children: ReactNode
  onClick?: () => void
  kind?: 'strong' | 'plain' | 'fail'
  type?: 'button' | 'submit'
  disabled?: boolean
}) {
  const styles = { strong: 'bg-ink text-[var(--paper)]', plain: 'bg-card text-ink', fail: 'bg-card text-fail' }[kind]
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`tab inline-flex min-h-12 items-center justify-center px-5 text-[16px] font-semibold active:translate-y-px disabled:opacity-40 ${styles}`}
    >
      {children}
    </button>
  )
}

/** Opción que se queda marcada. Verde = cumplido, ladrillo = no. */
export function Toggle({
  on,
  onClick,
  children,
  tone = 'done',
  label,
}: {
  on: boolean
  onClick: () => void
  children: ReactNode
  tone?: 'done' | 'fail' | 'ink'
  label?: string
}) {
  const onBg = { done: 'bg-done text-[var(--on-strong)] border-done', fail: 'bg-fail text-[var(--on-strong)] border-fail', ink: 'bg-ink text-[var(--paper)]' }[tone]
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={`tab min-h-12 px-3 text-[16px] font-semibold active:translate-y-px ${on ? onBg : 'bg-card text-ink'}`}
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
      className={`tab min-h-10 px-3 text-[15px] ${on ? 'bg-ink font-semibold text-[var(--paper)]' : 'bg-card text-ink'}`}
    >
      {children}
    </button>
  )
}

export function Area({ label, value, onChange, rows = 2, placeholder }: { label: string; value?: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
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

export function Page({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="space-y-5">
      <header className="pt-1">
        <h1 className="font-display text-[44px] leading-[1.05]">
          <span className="marker">{title}</span>
        </h1>
        {intro && <p className="mt-2 max-w-prose text-mute">{intro}</p>}
      </header>
      {children}
    </div>
  )
}
