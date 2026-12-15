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
