import type { ReactNode } from 'react'

export function Sheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {children}
      </div>
    </div>
  )
}

export const Logo = ({ name }: { name: string }) => <div className="logo">{(name || '?').trim()[0]}</div>

export const ACH_ICON: Record<string, string> = {
  made_man: '💍', la_famiglia: '🏛️', first_at_table: '⏱️', unicorn_in_family: '🦄', earner: '💵', heavy_hitter: '💰',
  golden_touch: '👑', clean_exit: '🚪', five_families: '🖐️', family_business: '🏢', sunday_dinner: '🍷',
  omerta_1y: '🤫', omerta_3y: '🤐', sponsor: '🤝'
}

const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
export const Icon = {
  home: <svg viewBox="0 0 24 24" {...s}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></svg>,
  portfolio: <svg viewBox="0 0 24 24" {...s}><path d="M4 19V9M10 19V5M16 19v-7M22 19H2" /></svg>,
  table: <svg viewBox="0 0 24 24" {...s}><ellipse cx="12" cy="9" rx="9" ry="4" /><path d="M6 12.5V20M18 12.5V20" /></svg>,
  intel: <svg viewBox="0 0 24 24" {...s}><path d="M4 5h16v11H8l-4 4z" /><path d="M8 9h8M8 12h5" /></svg>,
  life: <svg viewBox="0 0 24 24" {...s}><path d="M8 3h8l-1 7a3 3 0 0 1-6 0z" /><path d="M12 13v7M8.5 21h7" /></svg>,
  back: <svg viewBox="0 0 24 24" width="22" height="22" {...s}><path d="M15 5l-7 7 7 7" /></svg>
}

/* Brand elements: "єлушки" (left = bottom-left corner, right = top-right corner) and the handwritten logo */
const L_PATH = 'M12.5195 229.774C18.6866 235.235 26.7798 238.24 35.3324 238.24L134.165 237.309C141.233 237.309 152.755 228.905 153.144 223.474C153.267 221.766 152.666 219.188 149.132 216.61C144.025 212.873 134.43 210.448 129.111 211.501L107.995 214.75L33.9542 215.024C31.2329 215.024 28.7412 213.743 27.1508 211.485C25.2424 208.801 23.1573 201.067 23.8641 197.956L78.6966 80.247L91.4902 52.837C94.3706 46.3086 103.259 30.5521 105.998 29.0725L110.539 26.0524C112.165 25.0914 114.816 22.1171 115.505 20.8206C117.519 17.053 117.466 13.1024 115.363 9.38067C112.589 4.49965 106.864 1.11343 102.64 0.259247C101.739 0.0762085 100.82 0 99.9015 0C93.8051 0 87.7617 3.859 85.0934 9.74673L54.9294 75.1067L2.41174 187.797C2.18202 188.301 1.98771 188.804 1.82868 189.323C-2.7834 203.783 1.52818 220.042 12.5547 229.774H12.5195Z'
const R_PATH = 'M140.639 8.46552C134.472 3.00488 126.378 0 117.826 0L18.9931 0.930445C11.9248 0.930445 0.403438 9.33495 0.0146805 14.7651C-0.109015 16.4734 0.491718 19.0512 4.02588 21.629C9.13273 25.3661 18.728 27.7913 24.0469 26.7388L45.1635 23.4899L119.204 23.2154C121.925 23.2154 124.417 24.4966 126.007 26.7541C127.916 29.4387 130.001 37.172 129.294 40.2837L74.4616 157.993L61.668 185.403C58.7876 191.931 49.8993 207.687 47.1603 209.167L42.6189 212.187C40.9932 213.148 38.3426 216.122 37.6534 217.419C35.639 221.186 35.6919 225.137 37.7947 228.859C40.569 233.74 46.2944 237.126 50.5177 237.98C51.4189 238.163 52.3378 238.24 53.2567 238.24C59.3531 238.24 65.3965 234.381 68.0648 228.493L98.2288 163.133L150.746 50.4423C150.976 49.9389 151.17 49.4356 151.33 48.917C155.942 34.457 151.63 18.1971 140.603 8.46552H140.639Z'
export const BracketL = ({ h = 18, className = '' }: { h?: number; className?: string }) =>
  <svg className={`yel ${className}`} viewBox="0 0 154 239" height={h} width={h * 154 / 239} aria-hidden><path d={L_PATH} fill="currentColor" /></svg>
export const BracketR = ({ h = 18, className = '' }: { h?: number; className?: string }) =>
  <svg className={`yel ${className}`} viewBox="0 0 154 239" height={h} width={h * 154 / 239} aria-hidden><path d={R_PATH} fill="currentColor" /></svg>
export const BrandLogo = ({ h = 30 }: { h?: number }) => <img src="/logo-white.png" alt="Lowkey" height={h} style={{ height: h, width: 'auto', display: 'block' }} />

/* Custom tab-bar icons: ivory line work follows currentColor, one green accent each */
const G = '#22a77b'
const DARK = '#0b0b0b'
const ts = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.15, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
export const TabIcon = {
  home: (
    <svg viewBox="0 0 24 24" aria-hidden>
      <g transform="translate(6.6,3.4) scale(0.072)"><path d={L_PATH} fill={G} /></g>
    </svg>
  ),
  portfolio: (
    <svg viewBox="0 0 24 24" {...ts} aria-hidden>
      <rect x="3.4" y="7" width="15.4" height="9" rx="1" transform="rotate(-8 11 11.5)" />
      <rect x="5.2" y="9" width="15.4" height="9" rx="1" fill={DARK} />
      <circle cx="12.9" cy="13.5" r="1.6" />
      <rect x="9.6" y="7.6" width="3.2" height="11.8" rx="1" fill={G} stroke={G} />
    </svg>
  ),
  table: (
    <svg viewBox="0 0 24 24" {...ts} aria-hidden>
      <circle cx="12" cy="12" r="4.8" />
      <rect x="9.4" y="2.4" width="5.2" height="2.2" rx="1.1" fill={G} stroke={G} />
      {[60, 120, 180, 240, 300].map((a) => <rect key={a} x="9.4" y="2.4" width="5.2" height="2.2" rx="1.1" transform={`rotate(${a} 12 12)`} />)}
    </svg>
  ),
  intel: (
    <svg viewBox="0 0 24 24" {...ts} aria-hidden>
      <path d="M6.5 22C6.8 19.5 6.2 18 5.2 16.4C3.6 13.8 3.8 9 6 6.4C8.2 3.6 12.6 2.8 15.4 4.4C17.2 5.4 17.8 7.2 17.6 8.8L17.4 9.6C18.2 10.6 18.9 11.6 19.2 12.4C19.3 12.8 19 13.1 18.5 13.1L17.9 13.2C18 13.6 18.2 13.9 18 14.2C17.8 14.4 17.7 14.6 17.9 14.9C18 15.3 17.8 15.7 17.4 15.8C17.5 16.4 17.4 17 16.8 17.3C16 17.7 14.8 17.6 14 17.6C13.4 18.6 13.4 20.4 13.6 22" />
      <path d="M4.4 7.2L5.4 2.6Q10.6 1.2 15.8 3.2L16.6 7.4" fill={DARK} />
      <path d="M2.2 7.8Q10.6 6 20 8.4" />
      <g transform="translate(6.85 12.4) rotate(41)"><path d="M0 1L-0.2 -2.1Q-0.2 -2.8 0.5 -2.8H3.7Q4.4 -2.8 4.2 -2.1L4 -0.2H8.5L8.3 -2.1Q8.1 -2.8 8.8 -2.8H12Q12.7 -2.8 12.7 -2.1L12.5 1Q12.5 1.9 11.6 1.9H0.9Q0 1.9 0 1Z" fill={G} stroke={DARK} strokeWidth=".8" /></g>
      <path d="M14.4 21.4Q15 23.2 16.6 22.6Q17.6 21.6 16.6 21.8Q16 22.8 17.8 23.2Q19.4 23.4 19.8 22.2Q20 21.4 19.4 22Q19.2 23.4 21.2 23.2" stroke={G} />
    </svg>
  ),
  life: (
    <svg viewBox="0 0 24 24" {...ts} aria-hidden>
      <path d="M5 5.2L6 18.8Q6.2 20.4 7.8 20.4H16.2Q17.8 20.4 18 18.8L19 5.2" />
      <path d="M6.2 17.4H17.8" />
      <path d="M5.5 10.6H18.5" />
      <rect x="8" y="8.4" width="4" height="4" rx=".7" transform="rotate(-16 10 10.4)" fill={G} stroke={G} />
      <rect x="12.6" y="10.2" width="3.6" height="3.6" rx=".7" transform="rotate(18 14.4 12)" fill={G} stroke={G} />
    </svg>
  )
}
