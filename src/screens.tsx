import { useEffect, useMemo, useState } from 'react'
import { useStore, type Deal, type PositionValue, type Update } from './store'
import { supabase } from './supabase'
import { Sheet, Logo, ACH_ICON, Icon, BracketL, BracketR, BrandLogo } from './ui'
import { money, pct, mult, date, ago, sup, firstName, RANK_LABEL, RANKS, isAdmin } from './format'
import { pushStatus, enablePush, disablePush } from './push'
import { isIOS, isStandalone } from './auth'

export type Tab = 'home' | 'portfolio' | 'table' | 'intel' | 'life' | 'profile'

const KIND_LABEL: Record<string, string> = { company_update: 'Company', new_deal: 'New deal', revaluation: 'Revaluation', announcement: 'Family' }

function useTotals(positions: PositionValue[]) {
  return useMemo(() => {
    const invested = positions.reduce((a, p) => a + Number(p.amount_invested), 0)
    const net = positions.reduce((a, p) => a + Number(p.net_value), 0)
    const companies = new Set(positions.map((p) => p.company_id)).size
    return { invested, net, companies, ret: invested ? net / invested - 1 : 0 }
  }, [positions])
}

export function MafiaId({ n }: { n: number | null }) {
  if (n == null) return null
  return <span className="mafia-id num"><BracketL h={11} /><span>{String(n).padStart(2, '0')}</span><BracketR h={11} /></span>
}

function Topbar({ go, title }: { go: (t: Tab) => void; title?: string }) {
  const { member } = useStore()
  return (
    <div className="topbar">
      {title ? <h1 style={{ fontSize: 30, margin: 0 }}>{title}</h1> : <BrandLogo h={30} />}
      <div className="avatar" onClick={() => go('profile')}>{firstName(member?.full_name)[0] || '·'}</div>
    </div>
  )
}

function PushBanner() {
  const { member, toast } = useStore()
  const [st, setSt] = useState<string>('loading')
  useEffect(() => { pushStatus().then(setSt) }, [])
  if (st !== 'off' && !(st === 'unsupported' && isIOS() && !isStandalone())) return null
  if (st === 'unsupported') return (
    <div className="banner"><span>🔔</span><span>Add Lowkey to your Home Screen to get notified about new deals.</span></div>
  )
  return (
    <div className="banner" onClick={async () => {
      try { await enablePush(member!.id); setSt('on'); toast('Notifications are on') }
      catch (e: any) { toast(e.message === 'denied' ? 'Notifications are blocked in your settings' : 'Could not turn on notifications') }
    }}>
      <span>🔔</span><span>Turn on notifications for new deals and portfolio news</span>
    </div>
  )
}

/* ---------------- HOME ---------------- */
export function Home({ go }: { go: (t: Tab) => void }) {
  const { member, positions, deals, updates, achievements, earned } = useStore()
  const t = useTotals(positions)
  const [pos, setPos] = useState<PositionValue | null>(null)
  const [upd, setUpd] = useState<Update | null>(null)
  const open = deals.filter((d) => d.status === 'open')
  return (
    <>
      <Topbar go={go} />
      <PushBanner />
      <div className="eyebrow">Welcome back to the Family</div>
      <h1>{firstName(member?.full_name)}</h1>
      <div className="idline"><span className="rank">{RANK_LABEL[member!.rank]}</span><MafiaId n={member!.mafia_number} /></div>

      <div className="card hero" onClick={() => go('portfolio')}>
        <BracketR h={30} className="corner-r" /><BracketL h={30} className="corner-l" />
        <div className="eyebrow">Net capital · after fees</div>
        <div className="big num">{money(t.net, false)}</div>
        <div className={`num ${t.ret >= 0 ? 'pos' : 'neg'}`}>{pct(t.ret)} <span className="muted">all time</span></div>
        <div className="stats">
          <div><div className="eyebrow">Invested</div><div className="v num">{money(t.invested)}</div></div>
          <div><div className="eyebrow">Companies</div><div className="v num">{t.companies}</div></div>
          <div><div className="eyebrow">Multiple</div><div className="v num">{t.invested ? mult(t.net / t.invested) : '—'}</div></div>
        </div>
      </div>

      {positions.length > 0 && <>
        <h2>Positions <small onClick={() => go('portfolio')}>All</small></h2>
        <div className="strip">
          {positions.map((p) => (
            <div key={p.position_id} className="chip-card" onClick={() => setPos(p)}>
              <Logo name={p.company_name} />
              <div className="ellipsis" style={{ marginTop: 10, fontWeight: 500 }}>{p.company_name}</div>
              <div className="num" style={{ marginTop: 4 }}>{money(p.net_value)}</div>
              <div className={`num ${p.net_return >= 0 ? 'pos' : 'neg'}`} style={{ fontSize: 13 }}>{pct(p.net_return)}</div>
            </div>
          ))}
        </div>
      </>}

      <h2>The Table <small onClick={() => go('table')}>{open.length ? `${open.length} open` : 'All'}</small></h2>
      {open.length ? <div className="card" style={{ padding: '4px 18px' }}>{open.slice(0, 3).map((d) => <DealRow key={d.id} d={d} onClick={() => go('table')} />)}</div>
        : <div className="card muted">No open allocations right now. We will notify you when the Family has a new opportunity.</div>}

      <h2>Intel <small onClick={() => go('intel')}>All</small></h2>
      <div className="card" style={{ padding: '4px 18px' }}>
        {updates.slice(0, 3).map((u) => <UpdateRow key={u.id} u={u} onClick={() => setUpd(u)} />)}
        {!updates.length && <div className="empty">Quiet for now.</div>}
      </div>

      <h2>Achievements <small onClick={() => go('profile')}>{Object.keys(earned).length}/{achievements.length}</small></h2>
      <div className="strip">
        {achievements.filter((a) => earned[a.code]).map((a) => (
          <div key={a.code} className="chip-card" style={{ minWidth: 120, textAlign: 'center' }} onClick={() => go('profile')}>
            <div style={{ fontSize: 26 }}>{ACH_ICON[a.code] || '★'}</div>
            <div style={{ fontSize: 13, marginTop: 6, fontWeight: 500 }}>{a.name}</div>
          </div>
        ))}
        {!Object.keys(earned).length && <div className="muted" style={{ fontSize: 14 }}>Your first achievement comes with your first allocation.</div>}
      </div>

      {pos && <PositionSheet p={pos} onClose={() => setPos(null)} />}
      {upd && <UpdateSheet u={upd} onClose={() => setUpd(null)} />}
    </>
  )
}

/* ---------------- PORTFOLIO ---------------- */
export function Portfolio({ go }: { go: (t: Tab) => void }) {
  const { positions } = useStore()
  const t = useTotals(positions)
  const [sel, setSel] = useState<PositionValue | null>(null)
  const bySector = useMemo(() => {
    const m: Record<string, number> = {}
    positions.forEach((p) => { m[p.sector || 'Other'] = (m[p.sector || 'Other'] || 0) + Number(p.net_value) })
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }, [positions])
  return (
    <>
      <Topbar go={go} title="Portfolio" />
      <div className="card hero">
        <BracketR h={30} className="corner-r" /><BracketL h={30} className="corner-l" />
        <div className="eyebrow">Net value</div>
        <div className="big num">{money(t.net, false)}</div>
        <div className={`num ${t.ret >= 0 ? 'pos' : 'neg'}`}>{pct(t.ret)} · {money(t.net - t.invested)}</div>
        <div className="stats">
          <div><div className="eyebrow">Invested</div><div className="v num">{money(t.invested)}</div></div>
          <div><div className="eyebrow">Positions</div><div className="v num">{positions.length}</div></div>
          <div><div className="eyebrow">Multiple</div><div className="v num">{t.invested ? mult(t.net / t.invested) : '—'}</div></div>
        </div>
      </div>

      {bySector.length > 0 && t.net > 0 && <>
        <div style={{ display: 'flex', height: 8, borderRadius: 8, overflow: 'hidden', margin: '18px 0 8px', gap: 2 }}>
          {bySector.map(([s, v], i) => <div key={s} style={{ flex: v, background: ['#22a77b', '#c9a86a', '#6f8f86', '#8d897f', '#4f6b60', '#a2876a'][i % 6] }} />)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', fontSize: 12 }} className="muted">
          {bySector.map(([s, v], i) => <span key={s}><span style={{ color: ['#22a77b', '#c9a86a', '#6f8f86', '#8d897f', '#4f6b60', '#a2876a'][i % 6] }}>●</span> {s} {Math.round((v / t.net) * 100)}%</span>)}
        </div>
      </>}

      <h2>Positions</h2>
      <div className="card" style={{ padding: '4px 18px' }}>
        {positions.map((p) => (
          <div key={p.position_id} className="row" onClick={() => setSel(p)}>
            <div className="lft"><Logo name={p.company_name} /><div>
              <div className="t ellipsis">{p.company_name}</div>
              <div className="s">{p.sector || '—'} · since {date(p.invested_at)}</div>
            </div></div>
            <div className="r num"><div className="t">{money(p.net_value)}</div><div className={`s ${p.net_return >= 0 ? 'pos' : 'neg'}`}>{pct(p.net_return)}</div></div>
          </div>
        ))}
        {!positions.length && <div className="empty">No positions yet. Your allocations will appear here.</div>}
      </div>
      <p className="faint" style={{ fontSize: 12, marginTop: 14, lineHeight: 1.5 }}>
        Values are estimates based on each company's latest valuation mark, shown net of management fee and carried interest. They are not an offer or a guarantee of realisable value.
      </p>
      {sel && <PositionSheet p={sel} onClose={() => setSel(null)} />}
    </>
  )
}

function PositionSheet({ p, onClose }: { p: PositionValue; onClose: () => void }) {
  const years = p.amount_invested ? Math.round((Number(p.management_fee) / Number(p.amount_invested)) * 1000) / 10 : 0
  return (
    <Sheet onClose={onClose}>
      <div className="lft" style={{ marginBottom: 14 }}><Logo name={p.company_name} /><div><h1 style={{ fontSize: 28, margin: 0 }}>{p.company_name}</h1><div className="muted">{p.sector} · {p.status === 'exited' ? 'Exited' : 'Active'}</div></div></div>
      <div className="card hero" style={{ marginBottom: 14 }}>
        <div className="eyebrow">Your position today</div>
        <div className="big num">{money(p.net_value, false)}</div>
        <div className={`num ${p.net_return >= 0 ? 'pos' : 'neg'}`}>{pct(p.net_return)} net · company {mult(p.multiple)}</div>
      </div>
      <div className="card">
        <div className="kv"><span>Invested</span><span className="num">{money(p.amount_invested, false)}</span></div>
        <div className="kv"><span>Management fee ({years}%, charged upfront)</span><span className="num">−{money(p.management_fee, false)}</span></div>
        <div className="kv"><span>Capital at work</span><span className="num">{money(p.working_capital, false)}</span></div>
        <div className="kv"><span>Entry valuation</span><span className="num">{money(p.entry_valuation)}</span></div>
        <div className="kv"><span>Latest valuation{p.valuation_date ? ` · ${date(p.valuation_date)}` : ''}</span><span className="num">{money(p.current_valuation)}</span></div>
        <div className="kv"><span>Gross value</span><span className="num">{money(p.gross_value, false)}</span></div>
        <div className="kv"><span>Carry ({Math.round(Number(p.carry_rate) * 100)}% of profit)</span><span className="num">−{money(p.carry, false)}</span></div>
        <div className="kv total"><span>Net value</span><span className="num">{money(p.net_value, false)}</span></div>
      </div>
      <p className="faint" style={{ fontSize: 12, marginTop: 12 }}>Invested on {date(p.invested_at)}. Estimate based on the latest valuation mark.</p>
    </Sheet>
  )
}

/* ---------------- THE TABLE (deals) ---------------- */
function DealRow({ d, onClick }: { d: Deal; onClick: () => void }) {
  const { responses } = useStore()
  const r = responses[d.id]?.response
  return (
    <div className="row" onClick={onClick}>
      <div className="lft"><Logo name={d.companies?.name || d.title} /><div>
        <div className="t ellipsis">{d.companies?.name}</div>
        <div className="s ellipsis">{d.title}{d.deadline ? ` · until ${date(d.deadline)}` : ''}</div>
      </div></div>
      <div className="r">
        {r === 'in' ? <span className="tag green">I'm in</span> : r === 'later' ? <span className="tag gold">Later</span> : r === 'pass' ? <span className="tag">Pass</span>
          : d.status === 'open' ? <span className="tag green">Open</span> : <span className="tag">{d.status}</span>}
      </div>
    </div>
  )
}

export function Table({ go }: { go: (t: Tab) => void }) {
  const { deals } = useStore()
  const [sel, setSel] = useState<Deal | null>(null)
  const open = deals.filter((d) => d.status === 'open')
  const past = deals.filter((d) => d.status !== 'open')
  return (
    <>
      <Topbar go={go} title="The Table" />
      <p className="muted" style={{ marginTop: -8 }}>Allocations open to your rank. Tap a deal to tell us if you're in.</p>
      <h2>Open</h2>
      <div className="card" style={{ padding: '4px 18px' }}>
        {open.map((d) => <DealRow key={d.id} d={d} onClick={() => setSel(d)} />)}
        {!open.length && <div className="empty">No open allocations right now.</div>}
      </div>
      {past.length > 0 && <>
        <h2>Past deals</h2>
        <div className="card" style={{ padding: '4px 18px' }}>{past.map((d) => <DealRow key={d.id} d={d} onClick={() => setSel(d)} />)}</div>
      </>}
      {sel && <DealSheet d={sel} onClose={() => setSel(null)} />}
    </>
  )
}

function DealSheet({ d, onClose }: { d: Deal; onClose: () => void }) {
  const { member, responses, refresh, toast } = useStore()
  const cur = responses[d.id]
  const [amount, setAmount] = useState<string>(cur?.indicative_amount ? String(cur.indicative_amount) : '')
  const [busy, setBusy] = useState(false)
  async function respond(response: 'in' | 'later' | 'pass') {
    setBusy(true)
    const { error } = await supabase.from('deal_responses').upsert({
      deal_id: d.id, member_id: member!.id, response,
      indicative_amount: response === 'in' && amount ? Number(amount) : null, updated_at: new Date().toISOString()
    }, { onConflict: 'deal_id,member_id' })
    setBusy(false)
    if (error) { toast('Could not save. Try again.'); return }
    toast(response === 'in' ? 'Noted. The Family will be in touch.' : response === 'later' ? 'We will remind you before the deadline.' : 'Noted.')
    await refresh(); onClose()
  }
  return (
    <Sheet onClose={onClose}>
      <div className="lft" style={{ marginBottom: 6 }}><Logo name={d.companies?.name || ''} /><div><h1 style={{ fontSize: 28, margin: 0 }}>{d.companies?.name}</h1><div className="muted">{d.title}</div></div></div>
      {d.companies?.description && <p className="muted" style={{ lineHeight: 1.5 }}>{d.companies.description}</p>}
      {d.summary && <p style={{ lineHeight: 1.5 }}>{d.summary}</p>}
      <div className="card" style={{ margin: '14px 0' }}>
        <div className="kv"><span>Entry valuation</span><span className="num">{money(d.entry_valuation)}</span></div>
        {d.min_ticket && <div className="kv"><span>Minimum ticket</span><span className="num">{money(d.min_ticket, false)}</span></div>}
        {d.deadline && <div className="kv"><span>Deadline</span><span>{date(d.deadline)}</span></div>}
        <div className="kv"><span>Terms</span><span className="num">{Math.round(Number(d.mf_rate) * 1000) / 10}% × {d.mf_years}y MF · {Math.round(Number(d.carry_rate) * 100)}% carry</span></div>
        <div className="kv"><span>Open to</span><span>{RANK_LABEL[d.min_rank]} and above</span></div>
      </div>
      {d.status === 'open' ? (
        <>
          <label className="f"><span>Indicative amount, USD (optional)</span>
            <input className="input num" inputMode="numeric" placeholder={d.min_ticket ? String(d.min_ticket) : '50000'} value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} />
          </label>
          <button className={`btn primary block`} disabled={busy} onClick={() => respond('in')}>{cur?.response === 'in' ? "✓ I'm in · update" : "I'm in"}</button>
          <div className="btns" style={{ marginTop: 8 }}>
            <button className={`btn ${cur?.response === 'later' ? 'on' : ''}`} disabled={busy} onClick={() => respond('later')}>Later</button>
            <button className={`btn ${cur?.response === 'pass' ? 'on' : ''}`} disabled={busy} onClick={() => respond('pass')}>Pass</button>
          </div>
          <p className="faint" style={{ fontSize: 12, marginTop: 12 }}>"I'm in" is an expression of interest, not a commitment. The team will contact you with documents.</p>
        </>
      ) : <div className="muted">This allocation is {d.status}.</div>}
    </Sheet>
  )
}

/* ---------------- INTEL ---------------- */
function UpdateRow({ u, onClick }: { u: Update; onClick: () => void }) {
  return (
    <div className="row" onClick={onClick} style={{ alignItems: 'flex-start' }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
          <span className={`tag ${u.kind === 'new_deal' ? 'green' : u.kind === 'revaluation' ? 'gold' : ''}`}>{KIND_LABEL[u.kind]}</span>
          <span className="faint" style={{ fontSize: 12 }}>{u.companies?.name ? `${u.companies.name} · ` : ''}{ago(u.published_at)}</span>
        </div>
        <div className="t">{u.title}</div>
      </div>
    </div>
  )
}
function UpdateSheet({ u, onClose }: { u: Update; onClose: () => void }) {
  return (
    <Sheet onClose={onClose}>
      <span className={`tag ${u.kind === 'new_deal' ? 'green' : u.kind === 'revaluation' ? 'gold' : ''}`}>{KIND_LABEL[u.kind]}</span>
      <h1 style={{ fontSize: 28, marginTop: 12 }}>{u.title}</h1>
      <div className="faint" style={{ fontSize: 13 }}>{u.companies?.name ? `${u.companies.name} · ` : ''}{date(u.published_at, true)}</div>
      <p style={{ lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{u.body}</p>
    </Sheet>
  )
}
export function Intel({ go }: { go: (t: Tab) => void }) {
  const { updates } = useStore()
  const [sel, setSel] = useState<Update | null>(null)
  const [f, setF] = useState<string>('all')
  const list = updates.filter((u) => f === 'all' || u.kind === f)
  return (
    <>
      <Topbar go={go} title="Intel" />
      <p className="muted" style={{ marginTop: -8 }}>Word from the family business.</p>
      <div className="strip" style={{ margin: '14px -18px' }}>
        {[['all', 'All'], ['company_update', 'Portfolio'], ['new_deal', 'Deals'], ['revaluation', 'Revaluations'], ['announcement', 'Family']].map(([k, l]) =>
          <button key={k} className={`btn small ${f === k ? 'on' : ''}`} onClick={() => setF(k)}>{l}</button>)}
      </div>
      <div className="card" style={{ padding: '4px 18px' }}>
        {list.map((u) => <UpdateRow key={u.id} u={u} onClick={() => setSel(u)} />)}
        {!list.length && <div className="empty">Nothing here yet.</div>}
      </div>
      {sel && <UpdateSheet u={sel} onClose={() => setSel(null)} />}
    </>
  )
}

/* ---------------- LIFE (events) ---------------- */
export function Life({ go }: { go: (t: Tab) => void }) {
  const { events, rsvps, member, refresh, toast } = useStore()
  const now = Date.now()
  const upcoming = events.filter((e) => new Date(e.starts_at).getTime() >= now)
  const past = events.filter((e) => new Date(e.starts_at).getTime() < now).reverse()
  async function rsvp(id: string, status: string) {
    const { error } = await supabase.from('event_rsvps').upsert({ event_id: id, member_id: member!.id, status, updated_at: new Date().toISOString() }, { onConflict: 'event_id,member_id' })
    if (error) toast('Could not save'); else { toast(status === 'going' ? 'See you there.' : 'Noted.'); refresh() }
  }
  return (
    <>
      <Topbar go={go} title="Life" />
      <p className="muted" style={{ marginTop: -8 }}>Dinners, founder nights and gatherings of the Family.</p>
      <h2>Upcoming</h2>
      {upcoming.map((e) => (
        <div key={e.id} className="card">
          <div className="eyebrow">{date(e.starts_at, true)}{e.location ? ` · ${e.location}` : ''}</div>
          <h1 style={{ fontSize: 26, margin: '8px 0 6px' }}>{e.title}</h1>
          {e.description && <p className="muted" style={{ marginTop: 0, lineHeight: 1.5 }}>{e.description}</p>}
          <div className="btns">
            {[['going', 'Going'], ['maybe', 'Maybe'], ['no', "Can't"]].map(([k, l]) =>
              <button key={k} className={`btn small ${rsvps[e.id] === k ? 'on' : ''}`} onClick={() => rsvp(e.id, k)}>{l}</button>)}
          </div>
        </div>
      ))}
      {!upcoming.length && <div className="card empty">No gatherings scheduled yet.</div>}
      {past.length > 0 && <><h2>Past</h2><div className="card" style={{ padding: '4px 18px' }}>
        {past.map((e) => <div key={e.id} className="row" style={{ cursor: 'default' }}><div><div className="t">{e.title}</div><div className="s">{date(e.starts_at)}{e.location ? ` · ${e.location}` : ''}</div></div></div>)}
      </div></>}
    </>
  )
}

/* ---------------- PROFILE / ACHIEVEMENTS ---------------- */
export function Profile({ go, openAdmin }: { go: (t: Tab) => void; openAdmin: () => void }) {
  const { member, achievements, earned, toast } = useStore()
  const [sel, setSel] = useState<string | null>(null)
  const [push, setPush] = useState<string>('loading')
  useEffect(() => { pushStatus().then(setPush) }, [])
  const ri = RANKS.indexOf(member!.rank as any)
  const a = achievements.find((x) => x.code === sel)
  return (
    <>
      <div className="topbar">
        <button className="btn ghost small" onClick={() => go('home')}>{Icon.back}</button>
        <BrandLogo h={24} />
        <div style={{ width: 40 }} />
      </div>
      <h1>{member!.full_name}</h1>
      <div className="idline"><span className="rank">{RANK_LABEL[member!.rank]}</span><MafiaId n={member!.mafia_number} /></div>
      <div className="card">
        <div className="eyebrow">Rank in the Family</div>
        <div className="ladder">{RANKS.map((r, i) => <div key={r} className={i <= ri ? 'on' : ''} />)}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginTop: 8 }} className="faint">
          {RANKS.map((r) => <span key={r} style={{ color: r === member!.rank ? 'var(--text)' : undefined }}>{RANK_LABEL[r]}</span>)}
        </div>
        <div className="kv" style={{ marginTop: 14 }}><span>In the Family since</span><span>{date(member!.joined_at)}</span></div>
        <div className="kv"><span>Email</span><span className="ellipsis" style={{ maxWidth: '60%' }}>{member!.email}</span></div>
      </div>

      <h2>Achievements <small style={{ cursor: 'default' }}>{Object.keys(earned).length} of {achievements.length}</small></h2>
      <div className="ach-grid">
        {achievements.map((x) => (
          <div key={x.code} className={`ach ${earned[x.code] ? 'got' : ''}`} onClick={() => setSel(x.code)}>
            <div className="ic">{ACH_ICON[x.code] || '★'}</div>
            <div className="n">{x.name}</div>
          </div>
        ))}
      </div>

      <h2>Settings</h2>
      <div className="card" style={{ padding: '4px 18px' }}>
        <div className="row" onClick={async () => {
          if (push === 'on') { await disablePush(); setPush('off'); toast('Notifications off'); return }
          if (push === 'unsupported') { toast(isIOS() ? 'Add Lowkey to your Home Screen first' : 'This browser does not support notifications'); return }
          try { await enablePush(member!.id); setPush('on'); toast('Notifications are on') } catch (e: any) { toast(e.message === 'denied' ? 'Blocked in your phone settings' : 'Could not turn on') }
        }}>
          <div><div className="t">Notifications</div><div className="s">New deals and news on your companies</div></div>
          <span className={`tag ${push === 'on' ? 'green' : ''}`}>{push === 'on' ? 'On' : push === 'denied' ? 'Blocked' : 'Off'}</span>
        </div>
        {isAdmin(member!.rank) && <div className="row" onClick={openAdmin}><div><div className="t">Admin</div><div className="s">Members, deals, positions, news</div></div><span className="muted">→</span></div>}
        <div className="row" onClick={() => supabase.auth.signOut()}><div className="t neg">Sign out</div></div>
      </div>
      <p className="faint" style={{ fontSize: 12, textAlign: 'center', marginTop: 24 }}>Lowkey · private network · by invitation only</p>

      {a && <Sheet onClose={() => setSel(null)}>
        <div style={{ textAlign: 'center', padding: '10px 0 20px' }}>
          <div style={{ fontSize: 54, filter: earned[a.code] ? 'none' : 'grayscale(1) opacity(.4)' }}>{ACH_ICON[a.code] || '★'}</div>
          <h1 style={{ marginTop: 10 }}>{a.name}</h1>
          <p className="muted">{a.description}</p>
          {earned[a.code] ? <span className="tag gold">Earned {date(earned[a.code])}</span> : <span className="tag">Locked</span>}
        </div>
      </Sheet>}
    </>
  )
}
