export const RANKS = ['associate', 'soldato', 'caporegime', 'consigliere', 'don'] as const
export type Rank = typeof RANKS[number]
export const RANK_LABEL: Record<string, string> = {
  associate: 'Associate', soldato: 'Soldato', caporegime: 'Caporegime', consigliere: 'Consigliere', don: 'Don'
}
export const isAdmin = (rank?: string) => rank === 'consigliere' || rank === 'don'

export function money(v: number | string | null | undefined, compact = true): string {
  const n = Number(v ?? 0)
  if (!isFinite(n)) return '—'
  const sign = n < 0 ? '−' : ''
  const a = Math.abs(n)
  if (compact) {
    if (a >= 1e9) return `${sign}$${trim(a / 1e9)}B`
    if (a >= 1e6) return `${sign}$${trim(a / 1e6)}M`
    if (a >= 1e4) return `${sign}$${trim(a / 1e3)}K`
  }
  return `${sign}$${a.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}
function trim(x: number) { return x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1).replace(/\.0$/, '') : x.toFixed(2).replace(/0$/, '').replace(/\.0$/, '') }

export function pct(v: number | string | null | undefined): string {
  const n = Number(v ?? 0) * 100
  const s = n > 0 ? '+' : n < 0 ? '−' : ''
  return `${s}${Math.abs(n).toFixed(Math.abs(n) >= 100 ? 0 : 1)}%`
}
export const mult = (v: number | string) => `${Number(v).toFixed(2).replace(/0$/, '')}×`
export function date(v?: string | null, withTime = false) {
  if (!v) return '—'
  const d = new Date(v)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) })
}
export function ago(v?: string | null) {
  if (!v) return ''
  const s = (Date.now() - new Date(v).getTime()) / 1000
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  if (s < 86400 * 30) return `${Math.round(s / 86400)}d ago`
  return date(v)
}
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
export const sup = (n?: number | null) => n == null ? '' : String(n).padStart(2, '0').split('').map((c) => SUP[+c]).join('')
export const firstName = (full?: string) => (full || '').split(' ')[0]
