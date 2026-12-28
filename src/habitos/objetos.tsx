// Dibujos de la mochila: un objeto propio por hábito. El color sale de --h; el nivel agrega brillo.
import { Barra, Botella, Plato } from './cuerpo'
import { Frasco } from './mente'
import { Flor, Libro, Ticket } from './oficio'

const F = 'var(--h-fill)'
const L = 'var(--h-line)'
const K = 'var(--h-ink)'
const O = '#e3b04b'
const ART: Record<string, React.ReactNode> = {
  ejercicio: (
    <>
      <path d="M14 30c0-8 6-10 9-6v-8c0-5 7-5 7 0v-2c0-5 7-5 7 0v3c0-5 7-4 7 0v5c0-4 6-4 6 1v13c0 8-5 12-10 13v7H22v-8c-5-4-8-10-8-18z" fill={F} />
      <path d="M22 48h18M30 16v12M37 17v11M44 22v8" stroke={L} strokeWidth="2.5" />
    </>
  ),
  meditar: (
    <>
      <path d="M32 10c12 0 14 12 15 24l5 9H12l5-9c1-12 3-24 15-24z" fill={F} />
      <circle cx="32" cy="49" r="5" fill={O} />
      <path d="M32 10V5M20 34h24" stroke={L} strokeWidth="2.5" />
    </>
  ),
  camila: (
    <>
      <path d="M18 20h28l-3 32H21z" fill={L} />
      <path d="M16 20l16-11 16 11z" fill={F} />
      <path d="M27 46c-5-5 0-9 0-13 5 4 5 9 0 13zM37 46c-5-5 0-9 0-13 5 4 5 9 0 13z" fill={O} />
      <path d="M17 53h30" strokeWidth="5" stroke={F} />
    </>
  ),
  decision: (
    <>
      <path d="M32 7l20 7v16c0 14-9 22-20 27-11-5-20-13-20-27V14z" fill={F} />
      <path d="M37 21a11 11 0 1 0 4 17 13 13 0 0 1-4-17z" fill={O} />
    </>
  ),
  agua: (
    <>
      <circle cx="32" cy="36" r="20" fill={F} />
      <path d="M26 8h12v9H26z" fill={O} />
      <path d="M20 38q6-5 12 0t12 0" stroke="#fff" strokeWidth="2.5" fill="none" />
    </>
  ),
  comer: (
    <>
      <path d="M12 28h40c2 16-6 28-20 28S10 44 12 28z" fill={F} />
      <path d="M10 27h44M12 34c-7-1-7 9 1 9M52 34c7-1 7 9-1 9" fill="none" />
      <path d="M25 20c-4-5 3-6 0-12M38 20c-4-5 3-6 0-12" stroke={O} strokeWidth="3" fill="none" />
    </>
  ),
  skincare: (
    <>
      <ellipse cx="32" cy="24" rx="17" ry="18" fill={F} />
      <ellipse cx="32" cy="24" rx="12" ry="13" fill={L} />
      <path d="M32 42v16" strokeWidth="6" stroke={F} />
      <path d="M26 26l8-9M31 30l7-8" stroke="#fff" strokeWidth="2.5" />
    </>
  ),
  frances: (
    <>
      <path d="M10 38c0-16 12-27 26-27 11 0 18 8 18 18 0 14-12 24-26 24-10 0-18-5-18-15z" fill={F} />
      <path d="M46 30c0-6-5-9-10-9-8 0-13 6-13 12 0 5 4 8 8 8 4 0 7-3 7-6" stroke={L} strokeWidth="3" fill="none" />
    </>
  ),
  libros: (
    <>
      <circle cx="32" cy="32" r="23" fill={F} />
      <circle cx="32" cy="32" r="17" fill={L} />
      <path d="M41 21l-5 14-13 8 5-14z" fill={O} />
    </>
  ),
  diario: (
    <>
      <path d="M50 8C30 10 18 24 16 44l6 3c18-4 28-18 28-39z" fill={F} />
      <path d="M12 57c6-18 16-30 30-41M24 36l12-1M29 28l11-1" stroke={L} strokeWidth="2.5" fill="none" />
    </>
  ),
  gracias: (
    <>
      <path d="M20 16h24c0 6 6 8 6 15v20c0 4-3 6-6 6H20c-3 0-6-2-6-6V31c0-7 6-9 6-15z" fill={L} />
      <path d="M18 8h28v8H18z" fill={F} />
      <g fill={O}>
        <circle cx="26" cy="32" r="3.5" />
        <circle cx="39" cy="38" r="3.5" />
        <circle cx="28" cy="47" r="3.5" />
      </g>
    </>
  ),
  terapia: (
    <>
      <path d="M8 40l14-9 6 10-14 9z" fill={O} />
      <path d="M21 31l13-9 7 11-13 9z" fill={F} />
      <path d="M33 21l16-11 9 14-16 10z" fill={L} />
      <path d="M30 42l-6 15M31 42l9 15" />
    </>
  ),
  gastos: (
    <>
      <path d="M24 20c-12 8-16 34-4 37h24c12-3 8-29-4-37z" fill={F} />
      <path d="M22 10l4 10h12l4-10c-7 4-13-4-20 0z" fill={L} />
      <circle cx="32" cy="40" r="8" fill={O} />
    </>
  ),
  ukelele: (
    <>
      <path d="M30 27L48 9l5 5-18 18z" fill={L} />
      <path d="M28 25c8-3 16 5 12 13-2 4-6 3-8 8-3 9-14 13-21 6s-2-18 6-20c5-1 6-5 11-7z" fill={F} />
      <circle cx="27" cy="38" r="5" fill={O} />
    </>
  ),
}
export function Objeto({ id, nivel, className = '' }: { id: string; nivel: number; className?: string }) {
  return (
    <svg viewBox="-6 -4 76 72" className={className} aria-hidden="true">
      {nivel >= 4 && <circle cx="32" cy="32" r="33" fill="none" stroke={O} strokeWidth="2" strokeDasharray="3 5" />}
      <g stroke={K} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" style={nivel ? undefined : { filter: 'brightness(0)', opacity: 0.14 }}>
        {ART[id]}
      </g>
      {nivel >= 3 && <path d="M58 6l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill={O} />}
      {nivel >= 2 && <path d="M4 46l1.6 4 4 1.6-4 1.6L4 57l-1.6-3.8-4-1.6 4-1.6z" fill={O} />}
    </svg>
  )
}

/** Instrumento chico para la tarjeta de cada hábito, con tu avance real. */
export function Vivo({ id, x, className = 'h-[74px] w-full' }: { id: string; x: { n: number; v: number; on: string[]; title?: string; rango?: string; hon?: string }; className?: string }) {
  switch (id) {
    case 'ejercicio':
      return <Barra n={x.n} className={className} />
    case 'agua':
      return <Botella v={x.v} className={className} />
    case 'comer':
      return <Plato rango={x.rango} honesto={x.hon} className={className} />
    case 'camila':
      return <Flor on={x.on} className={className} />
    case 'libros':
      return <Libro v={x.v} title={x.title} className={className} />
    case 'gracias':
      return <Frasco n={x.n} className={className} />
    case 'gastos':
      return <Ticket done={x.on} className={className} />
    case 'meditar':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {[36, 27, 17].map((r, i) => (
            <circle key={r} cx="40" cy="40" r={r} fill={F} opacity={x.n ? 0.25 + i * 0.3 : 0.12 + i * 0.1} />
          ))}
        </svg>
      )
    case 'decision':
      return (
        <svg viewBox="0 0 100 60" className={className} aria-hidden="true">
          {x.on.map((s, i) => (
            <rect key={i} x={5 + (i % 10) * 9} y={8 + Math.floor(i / 10) * 15} width="7" height="12" rx="2" fill={s === 'cumplido' ? 'var(--h-mark)' : s === 'parcial' ? L : 'var(--card)'} stroke={L} />
          ))}
        </svg>
      )
    case 'skincare':
      return (
        <svg viewBox="0 0 100 60" className={className} aria-hidden="true" stroke={K} strokeWidth="2">
          <circle cx="28" cy="28" r="13" fill={x.on.includes('am') ? O : 'var(--card)'} />
          <path d="M80 18a15 15 0 1 0 3 21 13 13 0 0 1-3-21z" fill={x.on.includes('pm') ? F : 'var(--card)'} />
          <path d="M6 55h88" strokeWidth="4" />
        </svg>
      )
    case 'frances':
      return (
        <svg viewBox="0 0 100 64" className={className} aria-hidden="true">
          <path d="M20 8h60a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8H42L28 61V50h-8a8 8 0 0 1-8-8V16a8 8 0 0 1 8-8z" fill={x.n ? F : 'var(--card)'} stroke={K} strokeWidth="2.5" />
          <text x="50" y="36" textAnchor="middle" fontFamily="Baloo 2, sans-serif" fontSize="19" fill={x.n ? '#fff' : 'var(--ink)'}>
            Salut
          </text>
        </svg>
      )
    case 'diario':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path d="M16 6h40l10 10v58H16z" fill="var(--card)" stroke={K} strokeWidth="2.5" strokeLinejoin="round" />
          {[24, 35, 46, 57].map((y, i) => (
            <path key={y} d={`M25 ${y}h${i === 3 ? 18 : 32}`} stroke={x.n ? F : L} strokeWidth="3.5" strokeLinecap="round" />
          ))}
        </svg>
      )
    case 'terapia':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="12" y="14" width="56" height="54" rx="7" fill="var(--card)" stroke={K} strokeWidth="2.5" />
          <path d="M12 28h56" stroke={K} strokeWidth="2.5" />
          <path d="M12 21a7 7 0 0 1 7-7h42a7 7 0 0 1 7 7v7H12z" fill={F} />
          <text x="40" y="56" textAnchor="middle" fontFamily="Baloo 2, sans-serif" fontSize="22" fill="var(--ink)">
            {x.title || '?'}
          </text>
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 100 60" className={className} aria-hidden="true">
          <rect x="2" y="10" width="96" height="40" rx="6" fill="var(--h-deep)" />
          {[17, 25, 33, 41].map((y) => (
            <path key={y} d={`M2 ${y}h96`} stroke="#f3e6d6" strokeWidth="1.4" />
          ))}
          {x.n > 0 && <circle cx="30" cy="25" r="5" fill={O} />}
          {x.n > 1 && <circle cx="60" cy="33" r="5" fill={O} />}
        </svg>
      )
  }
}
