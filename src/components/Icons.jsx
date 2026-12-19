const S = ({ children, size = 22, stroke = 1.7, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    {children}
  </svg>
);

export const Icon = {
  cart: (p) => (
    <S {...p}>
      <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.5L21 8H6.2" />
      <circle cx="10" cy="20.2" r="1.2" />
      <circle cx="17" cy="20.2" r="1.2" />
    </S>
  ),
  search: (p) => (
    <S {...p}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </S>
  ),
  plus: (p) => (
    <S {...p}>
      <path d="M12 5v14M5 12h14" />
    </S>
  ),
  minus: (p) => (
    <S {...p}>
      <path d="M5 12h14" />
    </S>
  ),
  close: (p) => (
    <S {...p}>
      <path d="M6 6l12 12M18 6 6 18" />
    </S>
  ),
  back: (p) => (
    <S {...p}>
      <path d="M15 5l-7 7 7 7" />
    </S>
  ),
  chevron: (p) => (
    <S {...p}>
      <path d="m9 6 6 6-6 6" />
    </S>
  ),
  pin: (p) => (
    <S {...p}>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </S>
  ),
  phone: (p) => (
    <S {...p}>
      <path d="M5 4h3l1.6 4.2-2 1.3a11 11 0 0 0 6.9 6.9l1.3-2L20 16v3a2 2 0 0 1-2.2 2A16 16 0 0 1 3 6.2 2 2 0 0 1 5 4Z" />
    </S>
  ),
  check: (p) => (
    <S {...p}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </S>
  ),
  clock: (p) => (
    <S {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </S>
  ),
  bag: (p) => (
    <S {...p}>
      <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8Z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </S>
  ),
  truck: (p) => (
    <S {...p}>
      <path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17.5" cy="17.5" r="1.8" />
    </S>
  ),
  cash: (p) => (
    <S {...p}>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 9.5v5M18 9.5v5" />
    </S>
  ),
  sbp: (p) => (
    <S {...p}>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <path d="M10.5 18.5h3M9.5 10.5l2 2 3.5-4" />
    </S>
  ),
  shield: (p) => (
    <S {...p}>
      <path d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6Z" />
      <path d="m9 12 2 2 4-4" />
    </S>
  ),
  receipt: (p) => (
    <S {...p}>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z" />
      <path d="M9 8h6M9 12h6" />
    </S>
  ),
  globe: (p) => (
    <S {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5S9.5 6.1 12 3.5Z" />
    </S>
  ),
  edit: (p) => (
    <S {...p}>
      <path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17Z" />
    </S>
  ),
  trash: (p) => (
    <S {...p}>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </S>
  ),
  up: (p) => (
    <S {...p}>
      <path d="m6 15 6-6 6 6" />
    </S>
  ),
  down: (p) => (
    <S {...p}>
      <path d="m6 9 6 6 6-6" />
    </S>
  ),
  image: (p) => (
    <S {...p}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="m21 16-5-5-9 9" />
    </S>
  ),
  user: (p) => (
    <S {...p}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20.5a8 8 0 0 1 16 0" />
    </S>
  ),
  settings: (p) => (
    <S {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </S>
  ),
  play: (p) => (
    <S {...p}>
      <path d="M8 5.5v13l10.5-6.5Z" fill="currentColor" />
    </S>
  ),
  video: (p) => (
    <S {...p}>
      <rect x="3" y="6" width="13" height="12" rx="2.5" />
      <path d="m16 10.5 5-3v9l-5-3" />
    </S>
  ),
  flame: (p) => (
    <S {...p}>
      <path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.5 2.6-5.3 3.6-8.3.6 1.6 1.4 2.5 2.5 3.1C11.4 6.6 13 4.4 15 3c-.3 3 2.5 5.3 3.2 8 .9 3.7-1.4 10-6.2 10Z" />
    </S>
  ),
};

/** Line illustrations for categories, used as tasteful placeholders when a dish has no photo. */
export function CategoryArt({ kind, size = 64, stroke = 1.3 }) {
  const p = { size, stroke };
  switch (kind) {
    case 'grill':
      return (
        <S {...p}>
          <path d="M2.5 8.5h19M2.5 12.5h19" />
          <rect x="5" y="6.6" width="3.2" height="3.8" rx="1" />
          <rect x="9.5" y="6.6" width="3.2" height="3.8" rx="1" />
          <rect x="14" y="6.6" width="3.2" height="3.8" rx="1" />
          <rect x="6.5" y="10.6" width="3.2" height="3.8" rx="1" />
          <rect x="11" y="10.6" width="3.2" height="3.8" rx="1" />
          <rect x="15.5" y="10.6" width="3.2" height="3.8" rx="1" />
          <path d="M4 16.5h16l-1.5 3h-13ZM7 19.5 6 22M17 19.5l1 2.5" />
        </S>
      );
    case 'wrap':
      return (
        <S {...p}>
          <path d="M5 19 15.5 4.5a3 3 0 0 1 4.2 4.2L5 19Z" />
          <path d="M12.5 8.5c1.5.3 2.7 1.5 3 3M10 12c1.4.2 2.4 1.2 2.6 2.6" />
        </S>
      );
    case 'burger':
      return (
        <S {...p}>
          <path d="M4 10a8 5 0 0 1 16 0Z" />
          <path d="M3.5 13.2c1.5 1.2 3 1.2 4.3 0s3-1.2 4.2 0 3 1.2 4.2 0 3-1.2 4.3 0" />
          <path d="M4 16.5h16v1a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5Z" />
        </S>
      );
    case 'hotdog':
      return (
        <S {...p}>
          <path d="M5 15.5 15.5 5a3.2 3.2 0 0 1 4.5 4.5L9.5 20" />
          <path d="M3.5 14 14 3.5M10 20.5 20.5 10" />
          <path d="M9 13c1-1 1.5 0 2.5-1s1.5 0 2.5-1" />
        </S>
      );
    case 'plov':
      return (
        <S {...p}>
          <path d="M3 13h18a9 6 0 0 1-18 0Z" />
          <path d="M6 13c.6-2.6 3.2-4.4 6-4.4s5.4 1.8 6 4.4" />
          <circle cx="12" cy="7.2" r="1.6" />
          <path d="M9 11h.01M12.5 10.5h.01M15 11.3h.01M10.5 12h.01" strokeWidth="2.2" />
        </S>
      );
    case 'soup':
      return (
        <S {...p}>
          <path d="M3 12h18a9 7 0 0 1-18 0Z" />
          <path d="M9 4c-1 1.2 1 2 0 3.3M12.5 4c-1 1.2 1 2 0 3.3M16 4c-1 1.2 1 2 0 3.3" />
          <path d="M8 21h8" />
        </S>
      );
    case 'bakery':
      return (
        <S {...p}>
          <path d="M12 4 3.5 18.5h17Z" />
          <path d="M8 13.5h.01M12 11h.01M15.5 14h.01M11 16h.01" strokeWidth="2.2" />
        </S>
      );
    case 'salad':
      return (
        <S {...p}>
          <path d="M3 12h18a9 7 0 0 1-18 0Z" />
          <path d="M7.5 12c-.5-2.5 1-4.5 3.5-4.5M11 12c0-3 2-5.5 5-5.5-.2 2.4-1.4 4.4-3.5 5.5M15 12c.5-1.4 1.8-2.4 3.4-2.5" />
        </S>
      );
    case 'sides':
      return (
        <S {...p}>
          <path d="M6 10h12l-1.5 10h-9Z" />
          <path d="M8 10 7 4M10.5 10V3.5M13.5 10V4M16 10l1.2-5.5" />
        </S>
      );
    case 'tea':
      return (
        <S {...p}>
          <path d="M5 10h11v4a5.5 5.5 0 0 1-11 0Z" />
          <path d="M16 11.2h1.8a2.2 2.2 0 0 1 0 4.4H16M7.5 10V8.5a3 3 0 0 1 6 0V10M10.5 5.5V4" />
          <path d="M4 21h13" />
        </S>
      );
    default:
      return (
        <S {...p}>
          <path d="M3 12h18a9 7 0 0 1-18 0Z" />
          <path d="M12 5v3M8.5 6l1 2.5M15.5 6l-1 2.5" />
        </S>
      );
  }
}
