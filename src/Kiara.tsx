// Kiara: schnauzer sal y pimienta, orejas paradas, cejas y barba claras, collar rosa con placa de hueso.
// Dibujo original en trazo de caricatura.

export type Mood = 'feliz' | 'tranqui' | 'dormida'

const FUR = '#8a8f9c'
const MASK = '#40444f'
const CREAM = '#f1e8d4'
const EAR_IN = '#e8b7ac'
const LINE = '#2d1f47'

export default function Kiara({ mood = 'feliz', size = 120, className = '' }: { mood?: Mood; size?: number; className?: string }) {
  const sw = 4
  return (
    <svg viewBox="0 0 200 210" width={size} height={(size * 210) / 200} className={className} role="img" aria-label="Kiara" style={{ filter: 'url(#rough)' }}>
      <g stroke={LINE} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round">
        {/* cuerpo */}
        <path d="M44 210 C44 168 66 150 100 150 C134 150 156 168 156 210 Z" fill={FUR} />
        {/* orejas */}
        <path d="M58 84 C46 58 44 30 52 10 C70 22 86 44 92 64 Z" fill={MASK} />
        <path d="M63 74 C56 56 55 38 58 24 C69 34 79 48 83 62 Z" fill={EAR_IN} strokeWidth={2.5} />
        <path d="M142 84 C154 58 156 30 148 10 C130 22 114 44 108 64 Z" fill={MASK} />
        <path d="M137 74 C144 56 145 38 142 24 C131 34 121 48 117 62 Z" fill={EAR_IN} strokeWidth={2.5} />
        {/* cabeza */}
        <path d="M54 96 C54 66 74 54 100 54 C126 54 146 66 146 96 C146 118 138 132 100 134 C62 132 54 118 54 96 Z" fill={FUR} />
        {/* máscara oscura del hocico y ojos */}
        <path d="M70 96 C72 80 86 74 100 74 C114 74 128 80 130 96 C122 104 112 106 100 106 C88 106 78 104 70 96 Z" fill={MASK} strokeWidth={0} />
        {/* collar */}
        <path d="M62 146 C80 156 120 156 138 146 L140 158 C120 168 80 168 60 158 Z" fill="#ff8fb8" />
        <path d="M86 170 a6 6 0 1 1 6 -8 h16 a6 6 0 1 1 6 8 a6 6 0 1 1 -6 8 h-16 a6 6 0 1 1 -6 -8 z" fill="#d9dde6" strokeWidth={3} />
        {/* barba */}
        <path
          d="M71 112 C78 105 90 107 100 107 C110 107 122 105 129 112 C137 130 133 152 121 162 C113 168 107 164 100 168 C93 164 87 168 79 162 C67 152 63 130 71 112 Z"
          fill={CREAM}
        />
        {/* cejas */}
        <path d="M64 82 C72 70 86 68 96 76 C88 80 78 84 66 88 Z" fill={CREAM} strokeWidth={3} />
        <path d="M136 82 C128 70 114 68 104 76 C112 80 122 84 134 88 Z" fill={CREAM} strokeWidth={3} />
      </g>
      {/* ojos */}
      {mood === 'dormida' ? (
        <g stroke={LINE} strokeWidth={4} fill="none" strokeLinecap="round">
          <path d="M74 94 q8 6 16 0" />
          <path d="M110 94 q8 6 16 0" />
        </g>
      ) : (
        <g>
          <circle cx="82" cy="94" r="7.5" fill="#120a1f" />
          <circle cx="118" cy="94" r="7.5" fill="#120a1f" />
          <circle cx="84.5" cy="91.5" r="2.4" fill="#fff" />
          <circle cx="120.5" cy="91.5" r="2.4" fill="#fff" />
        </g>
      )}
      {/* nariz */}
      <path d="M88 108 C88 102 112 102 112 108 C112 116 104 120 100 120 C96 120 88 116 88 108 Z" fill="#120a1f" stroke={LINE} strokeWidth={3} />
      <ellipse cx="95" cy="107" rx="3.5" ry="2" fill="#fff" opacity=".7" />
      {/* boca */}
      {mood === 'feliz' ? (
        <g stroke={LINE} strokeWidth={3.5} strokeLinejoin="round">
          <path d="M84 126 C88 146 112 146 116 126 C108 130 92 130 84 126 Z" fill="#3a1830" />
          <path d="M92 136 C94 146 106 146 108 136 C104 133 96 133 92 136 Z" fill="#ff7f9e" strokeWidth={2.5} />
        </g>
      ) : (
        <path d="M90 128 q10 7 20 0" stroke={LINE} strokeWidth={3.5} fill="none" strokeLinecap="round" />
      )}
      {mood === 'dormida' && (
        <text x="150" y="44" fontFamily="'Gochi Hand', cursive" fontSize="22" fill="currentColor">
          z
        </text>
      )}
    </svg>
  )
}
