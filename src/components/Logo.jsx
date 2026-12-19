export function Emblem({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="fl-o" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6d08f" />
          <stop offset=".55" stopColor="#d98b45" />
          <stop offset="1" stopColor="#9b2a35" />
        </linearGradient>
        <linearGradient id="fl-i" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff1cf" />
          <stop offset="1" stopColor="#f0b25e" />
        </linearGradient>
      </defs>
      <path
        d="M32 4c4.2 10.5 16 16.6 14.2 33.4C45.2 47.6 39 54 32 54c-8.6 0-15.4-6.2-15.4-15 0-8 5-12 7.4-19.2 2.6 4.8 3.8 7.6 6.2 8.9C29.8 20.2 28.6 12.8 32 4Z"
        fill="url(#fl-o)"
      />
      <path
        d="M33.2 27.5c3 6.2 8 8.8 7 16.2-.6 4.6-4 7.6-8.2 7.6-4.4 0-7.6-3.2-7.6-7.4 0-4 2.8-6.2 4-10 1.6 2.6 2.8 3.2 4 3.2.6-3 .2-5.6.8-9.6Z"
        fill="url(#fl-i)"
      />
      <path d="M6 60c8-5 17-7.6 26-7.6S50 55 58 60" fill="none" stroke="#d9a86c" strokeWidth="2.2" strokeLinecap="round" />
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
