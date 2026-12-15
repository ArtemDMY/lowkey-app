import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type Member = { id: string; email: string; full_name: string; mafia_number: number | null; rank: string; joined_at: string }
export type PositionValue = {
  position_id: string; member_id: string; deal_id: string; company_id: string; company_name: string; sector: string | null
  amount_invested: number; invested_at: string; status: string; entry_valuation: number; current_valuation: number
  valuation_date: string | null; management_fee: number; working_capital: number; multiple: number; gross_value: number
  carry_rate: number; carry: number; net_value: number; net_return: number
}
export type Deal = {
  id: string; company_id: string; title: string; summary: string | null; status: string; min_rank: string
  entry_valuation: number; mf_rate: number; mf_years: number; carry_rate: number; min_ticket: number | null
  deadline: string | null; published_at: string | null; companies?: { name: string; sector: string | null; description: string | null; website: string | null }
}
export type Update = { id: string; kind: string; company_id: string | null; deal_id: string | null; title: string; body: string | null; published_at: string | null; companies?: { name: string } | null }
export type Event = { id: string; title: string; description: string | null; location: string | null; starts_at: string; min_rank: string }
export type Achievement = { code: string; name: string; description: string; icon: string | null; sort: number }

type Data = {
  member: Member | null
  positions: PositionValue[]
  deals: Deal[]
  responses: Record<string, { response: string; indicative_amount: number | null }>
  updates: Update[]
  events: Event[]
  rsvps: Record<string, string>
  achievements: Achievement[]
  earned: Record<string, string>
}

type Ctx = Data & {
  session: Session | null
  ready: boolean
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  toast: (m: string) => void
}

const empty: Data = { member: null, positions: [], deals: [], responses: {}, updates: [], events: [], rsvps: {}, achievements: [], earned: {} }
const C = createContext<Ctx>(null as any)
export const useStore = () => useContext(C)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<Data>(empty)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const refresh = useCallback(async () => {
    if (!session) { setData(empty); return }
    setLoading(true); setError(null)
    try {
      const { data: me, error: e1 } = await supabase.from('members').select('*').eq('user_id', session.user.id).maybeSingle()
      if (e1) throw e1
      if (!me) { setData(empty); setError('not_member'); return }
      const nowIso = new Date().toISOString()
      const [pos, deals, resp, upd, ev, rs, ach, earned] = await Promise.all([
        supabase.from('position_values').select('*').eq('member_id', me.id).order('invested_at', { ascending: false }),
        supabase.from('deals').select('*, companies(name, sector, description, website)').neq('status', 'draft').not('published_at', 'is', null).lte('published_at', nowIso).order('published_at', { ascending: false }),
        supabase.from('deal_responses').select('deal_id, response, indicative_amount').eq('member_id', me.id),
        supabase.from('updates').select('*, companies(name)').not('published_at', 'is', null).lte('published_at', nowIso).order('published_at', { ascending: false }).limit(100),
        supabase.from('events').select('*').order('starts_at', { ascending: true }),
        supabase.from('event_rsvps').select('event_id, status').eq('member_id', me.id),
        supabase.from('achievements').select('*').order('sort'),
        supabase.from('member_achievements').select('code, awarded_at').eq('member_id', me.id)
      ])
      for (const r of [pos, deals, resp, upd, ev, rs, ach, earned]) if (r.error) throw r.error
      // An admin can read every deal; the investor view shows only deals open to their own rank or held by them.
      const order = ['associate', 'soldato', 'caporegime', 'consigliere', 'don']
      const held = new Set((pos.data || []).map((p: any) => p.deal_id))
      const visibleDeals = (deals.data || []).filter((d: any) => held.has(d.id) || order.indexOf(d.min_rank) <= order.indexOf(me.rank))
      setData({
        member: me,
        positions: (pos.data || []) as any,
        deals: visibleDeals as any,
        responses: Object.fromEntries((resp.data || []).map((r: any) => [r.deal_id, r])),
        updates: (upd.data || []) as any,
        events: ((ev.data || []) as any[]).filter((e) => order.indexOf(e.min_rank) <= order.indexOf(me.rank)),
        rsvps: Object.fromEntries((rs.data || []).map((r: any) => [r.event_id, r.status])),
        achievements: (ach.data || []) as any,
        earned: Object.fromEntries((earned.data || []).map((r: any) => [r.code, r.awarded_at]))
      })
    } catch (e: any) {
      setError(e?.message || 'Something went wrong')
    } finally { setLoading(false) }
  }, [session])

  useEffect(() => { refresh() }, [refresh])

  const toast = useCallback((m: string) => { setToastMsg(m); setTimeout(() => setToastMsg(null), 2600) }, [])

  return (
    <C.Provider value={{ ...data, session, ready, loading, error, refresh, toast }}>
      {children}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </C.Provider>
  )
}
