import { useId, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

const P = (d: string) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: d }} />
)
const PATHS: Record<string, string> = {
  ejercicio: '<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>',
  meditar: '<circle cx="12" cy="6" r="2.5"/><path d="M5 18c2-1 4-1.5 7-1.5s5 .5 7 1.5M8 13l4-3 4 3"/>',
  camila: '<path d="M12 20s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.5C19 15.6 12 20 12 20z"/>',
  decision: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  agua: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  comer: '<path d="M4 11h16a8 8 0 0 1-16 0zM9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4"/>',
  skincare: '<rect x="8" y="8" width="8" height="12" rx="2"/><path d="M10 8V5h4v3"/>',
  frances: '<path d="M4 5h16v10H9l-5 4z"/><path d="M9 10h6"/>',
  libros: '<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
  diario: '<path d="M15 4l5 5-11 11H4v-5z"/>',
  gracias: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>',
  terapia: '<path d="M4 6h11v7H8l-4 3zM15 10h5v7l-3-2h-6v-2"/>',
  gastos: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h2M3 10h18"/>',
  ukelele: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  dia: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.5"/><circle cx="4.5" cy="12" r="1.5"/><circle cx="4.5" cy="18" r="1.5"/>',
  habitos: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  analiticos: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  ayuda: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M6.3 6.3l3.2 3.2M14.5 14.5l3.2 3.2M17.7 6.3l-3.2 3.2M9.5 14.5l-3.2 3.2"/>',
  perfil: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  casa: '<path d="M4 11l8-7 8 7v9H4z"/>',
}
export const Icon = ({ name, className = 'size-5' }: { name: string; className?: string }) => <span className={`inline-grid ${className}`}>{P(PATHS[name] ?? '')}</span>
// Barra de abajo: dibujos llenos y a color
const NAVI: Record<string, ReactNode> = {
  dia: (
    <>
      <path d="M7 25c-4-5 8-6 6-11S6 9 9 4" fill="none" stroke="#f2a33c" strokeWidth="5" strokeLinecap="round" />
      <path d="M16 3v11M16 4l9 3-9 4z" stroke="#c9333f" strokeWidth="2.4" strokeLinejoin="round" fill="#ff5d6c" />
    </>
  ),
  habitos: (
    <>
      <rect x="3" y="3" width="10" height="10" rx="3.5" fill="#ff6b57" />
      <rect x="15" y="3" width="10" height="10" rx="3.5" fill="#ffc53d" />
      <rect x="3" y="15" width="10" height="10" rx="3.5" fill="#2aa4f4" />
      <rect x="15" y="15" width="10" height="10" rx="3.5" fill="#35b56a" />
    </>
  ),
  analiticos: (
    <>
      <rect x="3" y="14" width="6" height="11" rx="2.5" fill="#7fd6f5" />
      <rect x="11" y="4" width="6" height="21" rx="2.5" fill="#1c8fe0" />
      <rect x="19" y="10" width="6" height="15" rx="2.5" fill="#4db6f0" />
    </>
  ),
  ayuda: (
    <>
      <circle cx="14" cy="14" r="8.5" fill="none" stroke="#fff" strokeWidth="6.5" />
      <circle cx="14" cy="14" r="8.5" fill="none" stroke="#ef4f5f" strokeWidth="6.5" strokeDasharray="6.68 6.68" />
      <circle cx="14" cy="14" r="11.7" fill="none" stroke="#c9333f" strokeWidth="1.4" />
      <circle cx="14" cy="14" r="5.3" fill="none" stroke="#c9333f" strokeWidth="1.4" />
    </>
  ),
  perfil: (
    <>
      <path d="M3 25c0-7 5-10 11-10s11 3 11 10z" fill="#8d6bd9" />
      <circle cx="14" cy="9" r="6.5" fill="#f3b98c" />
      <path d="M7.5 8.5C7 3 11 1.5 14 1.5S21 3 20.5 8.5C18 6 11 8 7.5 8.5z" fill="#5b3a29" />
    </>
  ),
  ajustes: (
    <>
      <path d="M4 9h20M4 19h20" stroke="#8fa1b8" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="18" cy="9" r="5" fill="#12a594" />
      <circle cx="10" cy="19" r="5" fill="#ff8b3d" />
    </>
  ),
}
export const NavIcon = ({ name, className = 'size-7' }: { name: string; className?: string }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    {NAVI[name]}
  </svg>
)
export const Check = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)
export const Dot = ({ color, size = 8 }: { color: string; size?: number }) => (
  <i className="inline-block shrink-0 rounded-full" style={{ background: color, width: size, height: size }} />
)

/** Retraso de la cascada de entrada. */
export const st = (i: number) => ({ className: 'st', style: { '--i': i } as CSSProperties })

export const Brand = () => (
  <Link to="/" className="inline-flex min-h-11 items-center font-display text-[19px]" aria-label="Rebuild 2027. Ir a Inicio">
    Rebuild 2027
  </Link>
)

export function Card({ title, hint, children, tone, id, i = 0 }: { title?: ReactNode; hint?: string; children: ReactNode; tone?: 'note' | 'fail'; id?: string; i?: number }) {
  const bg = tone === 'note' ? 'bg-soft' : tone === 'fail' ? 'bg-[color-mix(in_oklab,var(--fail)_10%,var(--card))]' : ''
  return (
    <section id={id} className={`sheet st p-4 ${bg}`} style={{ '--i': i } as CSSProperties}>
      {title && <h2 className="font-display text-[19px] leading-snug">{title}</h2>}
      {hint && <p className="mt-0.5 text-[15px] text-mute">{hint}</p>}
      <div className={title || hint ? 'mt-3' : ''}>{children}</div>
    </section>
  )
}

export function Btn({
  children,
  onClick,
  kind = 'strong',
  type = 'button',
  disabled,
  full,
}: {
  children: ReactNode
  onClick?: () => void
  kind?: 'strong' | 'plain' | 'fail'
  type?: 'button' | 'submit'
  disabled?: boolean
  full?: boolean
}) {
  const styles = { strong: 'bg-accent text-[var(--on-accent)] border-accent', plain: 'bg-card text-ink', fail: 'bg-card text-fail' }[kind]
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`tab inline-flex min-h-12 items-center justify-center px-4 text-[16px] font-medium disabled:opacity-40 ${styles} ${full ? 'w-full' : ''}`}>
      {children}
    </button>
  )
}

export function Toggle({ on, onClick, children, tone = 'done', label }: { on: boolean; onClick: () => void; children: ReactNode; tone?: 'done' | 'fail' | 'ink'; label?: string }) {
  const onBg = tone === 'fail' ? 'bg-fail text-[var(--on-strong)] border-fail' : 'bg-accent text-[var(--on-accent)] border-accent'
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className={`tab min-h-11 px-3 text-[15px] font-medium ${on ? onBg : 'bg-card text-ink'}`}>
      {children}
    </button>
  )
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`tab min-h-10 px-3 text-[15px] ${on ? 'border-accent bg-accent text-[var(--on-accent)]' : 'bg-card text-ink'}`}>
      {children}
    </button>
  )
}

export function Area({ label, value, onChange, rows = 2, placeholder }: { label: string; value?: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="text-[15px] text-ink2">
        {label}
      </label>
      <textarea id={id} rows={rows} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="field mt-1 resize-y" />
    </div>
  )
}

export function Page({ title, intro, kicker, children }: { title: string; intro?: string; kicker?: string; children: ReactNode }) {
  return (
    <div className="space-y-3 px-5 pb-36">
      <Brand />
      <header {...st(0)}>
        {kicker && <p className="text-[14px] text-mute">{kicker}</p>}
        <h1 className="font-display text-[32px] leading-[1.08] ">{title}</h1>
        {intro && <p className="mt-1.5 max-w-prose text-ink2">{intro}</p>}
      </header>
      {children}
    </div>
  )
}
