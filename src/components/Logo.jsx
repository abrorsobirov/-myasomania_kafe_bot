const FLAME =
  'M118 6 C150 70 214 104 206 200 C200 268 158 304 104 304 C48 304 8 266 8 206 C8 150 44 124 56 78 C72 106 78 126 92 138 C84 96 92 48 118 6 Z M112 128 C128 176 172 196 160 254 C154 282 134 296 112 300 C132 270 134 238 120 212 C110 238 92 254 70 262 C82 226 104 186 112 128 Z';

export function Emblem({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="-20 -6 254 330" aria-hidden="true">
      <defs>
        <linearGradient id="mm-fl" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e2402e" />
          <stop offset=".45" stopColor="#f2622a" />
          <stop offset="1" stopColor="#f8a332" />
        </linearGradient>
      </defs>
      <path d={FLAME} fill="url(#mm-fl)" fillRule="evenodd" />
    </svg>
  );
}

export default function Logo({ compact = false, subtitle = 'кафе-бистро' }) {
  return (
    <div className={'logo' + (compact ? ' logo--compact' : '')}>
      <Emblem size={compact ? 30 : 40} />
      <div className="logo__text">
        <div className="logo__word">
          МЯСОМАНИЯ <span>№1</span>
        </div>
        <div className="logo__sub">{subtitle}</div>
      </div>
    </div>
  );
}
