import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { useStore } from './store'
import { Sheet, BrandLogo } from './ui'
import { money, date, RANKS, RANK_LABEL, pct } from './format'

type Field = {
  key: string; label: string
  type: 'text' | 'textarea' | 'number' | 'money' | 'date' | 'datetime' | 'select' | 'percent' | 'bool' | 'publish'
  options?: [string, string][]; required?: boolean; hint?: string
}
type Section = {
  id: string; title: string; table: string; select: string; order: [string, boolean]
  columns: { label: string; render: (r: any) => any }[]
  fields: Field[]; defaults: Record<string, any>
  extra?: (row: any, reload: () => void) => any
  afterSave?: (saved: any, prev: any | null, form: any) => Promise<string | void>
}

async function notify(update_id: string) {
  try {
    const { data, error } = await supabase.functions.invoke('notify', { body: { update_id } })
    if (error) return 'saved (notification service not reachable)'
    return `sent to ${data?.sent ?? 0} device(s)`
  } catch { return 'saved (notification service not reachable)' }
}

function toInput(f: Field, v: any) {
  if (v == null) return f.type === 'bool' || f.type === 'publish' ? false : ''
  if (f.type === 'percent') return String(Math.round(Number(v) * 10000) / 100)
  if (f.type === 'datetime') { const d = new Date(v); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16) }
  if (f.type === 'publish') return !!v
  return v
}
function fromInput(f: Field, v: any, prev: any) {
  if (f.type === 'bool') return !!v
  if (f.type === 'publish') return v ? (prev || new Date().toISOString()) : null
  if (v === '' || v == null) return null
  if (f.type === 'number' || f.type === 'money') return Number(String(v).replace(/[^\d.]/g, ''))
  if (f.type === 'percent') return Number(v) / 100
  if (f.type === 'datetime') return new Date(v).toISOString()
  if (f.type === 'text' && f.key === 'email') return String(v).trim().toLowerCase()
  return v
}

export function Admin({ onExit }: { onExit: () => void }) {
  const { refresh: refreshApp } = useStore()
  const [tab, setTab] = useState('members')
  const [lists, setLists] = useState<{ members: any[]; companies: any[]; deals: any[] }>({ members: [], companies: [], deals: [] })
  const loadLists = useCallback(async () => {
    const [m, c, d] = await Promise.all([
      supabase.from('members').select('id, full_name, email').order('full_name'),
      supabase.from('companies').select('id, name').order('name'),
      supabase.from('deals').select('id, title, companies(name)').order('created_at', { ascending: false })
    ])
    setLists({ members: m.data || [], companies: c.data || [], deals: d.data || [] })
  }, [])
  useEffect(() => { loadLists() }, [loadLists])

  const rankOpts: [string, string][] = RANKS.map((r) => [r, RANK_LABEL[r]])
  const memberOpts: [string, string][] = lists.members.map((m) => [m.id, `${m.full_name} · ${m.email}`])
  const companyOpts: [string, string][] = lists.companies.map((c) => [c.id, c.name])
  const dealOpts: [string, string][] = lists.deals.map((d) => [d.id, `${d.companies?.name} — ${d.title}`])

  const sections: Section[] = useMemo(() => [
    {
      id: 'members', title: 'Members', table: 'members', select: '*', order: ['created_at', false],
      columns: [
        { label: 'Name', render: (r) => r.full_name }, { label: 'Email', render: (r) => r.email },
        { label: 'Rank', render: (r) => RANK_LABEL[r.rank] }, { label: 'ID', render: (r) => r.mafia_number ?? '—' },
        { label: 'Signed in', render: (r) => r.user_id ? '✓' : '—' }
      ],
      fields: [
        { key: 'full_name', label: 'Full name', type: 'text', required: true },
        { key: 'email', label: 'Email (used to sign in)', type: 'text', required: true },
        { key: 'rank', label: 'Rank', type: 'select', options: rankOpts, required: true },
        { key: 'mafia_number', label: 'Mafia ID number', type: 'number' },
        { key: 'joined_at', label: 'In the Family since', type: 'date' },
        { key: 'referred_by', label: 'Vouched for by (Sponsor)', type: 'select', options: memberOpts }
      ],
      defaults: { rank: 'associate', joined_at: new Date().toISOString().slice(0, 10) }
    },
    {
      id: 'companies', title: 'Companies', table: 'companies', select: '*', order: ['name', true],
      columns: [
        { label: 'Company', render: (r) => r.name }, { label: 'Sector', render: (r) => r.sector || '—' },
        { label: 'Latest valuation', render: (r) => money(r.current_valuation) }, { label: 'As of', render: (r) => date(r.valuation_date) }
      ],
      fields: [
        { key: 'name', label: 'Name', type: 'text', required: true },
        { key: 'sector', label: 'Sector (Defense, AI, Fintech…)', type: 'text' },
        { key: 'current_valuation', label: 'Latest valuation, USD', type: 'money', hint: 'Changing this re-prices every position in this company' },
        { key: 'valuation_date', label: 'Valuation date', type: 'date' },
        { key: 'website', label: 'Website', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' },
        { key: '_announce', label: 'Announce revaluation to holders (Intel + notification)', type: 'bool' }
      ],
      defaults: {},
      afterSave: async (saved, prev, form) => {
        if (!form._announce || !prev || Number(prev.current_valuation) === Number(saved.current_valuation)) return
        const chg = prev.current_valuation ? Number(saved.current_valuation) / Number(prev.current_valuation) - 1 : 0
        const { data } = await supabase.from('updates').insert({
          kind: 'revaluation', company_id: saved.id, title: `${saved.name} revalued at ${money(saved.current_valuation)}`,
          body: `The latest valuation mark is ${money(saved.current_valuation)} (${pct(chg)} vs previous). Your position has been updated.`,
          published_at: new Date().toISOString(), notify: true
        }).select().single()
        if (data) return notify(data.id)
      }
    },
    {
      id: 'deals', title: 'Deals', table: 'deals', select: '*, companies(name)', order: ['created_at', false],
      columns: [
        { label: 'Company', render: (r) => r.companies?.name }, { label: 'Deal', render: (r) => r.title },
        { label: 'Status', render: (r) => r.status }, { label: 'Open to', render: (r) => RANK_LABEL[r.min_rank] + '+' },
        { label: 'Entry', render: (r) => money(r.entry_valuation) }, { label: 'Published', render: (r) => r.published_at ? date(r.published_at) : 'draft' }
      ],
      fields: [
        { key: 'company_id', label: 'Company', type: 'select', options: companyOpts, required: true },
        { key: 'title', label: 'Deal title (e.g. Series B SPV)', type: 'text', required: true },
        { key: 'status', label: 'Status', type: 'select', options: [['draft', 'Draft'], ['open', 'Open'], ['closed', 'Closed'], ['exited', 'Exited']], required: true },
        { key: 'min_rank', label: 'Open to rank and above', type: 'select', options: rankOpts, required: true },
        { key: 'entry_valuation', label: 'Entry valuation, USD', type: 'money', required: true },
        { key: 'min_ticket', label: 'Minimum ticket, USD', type: 'money' },
        { key: 'mf_rate', label: 'Management fee, % per year', type: 'percent', required: true },
        { key: 'mf_years', label: 'Management fee years', type: 'number', required: true },
        { key: 'carry_rate', label: 'Carry, %', type: 'percent', required: true },
        { key: 'deadline', label: 'Deadline', type: 'date' },
        { key: 'summary', label: 'Summary for investors', type: 'textarea' },
        { key: 'published_at', label: 'Published (visible to investors)', type: 'publish' },
        { key: '_announce', label: 'Announce as a new deal (Intel + notification)', type: 'bool' }
      ],
      defaults: { status: 'draft', min_rank: 'associate', mf_rate: 0.02, mf_years: 5, carry_rate: 0.2 },
      afterSave: async (saved, prev, form) => {
        if (!form._announce || !saved.published_at || saved.status !== 'open') return
        if (prev?.published_at) return
        const name = lists.companies.find((c) => c.id === saved.company_id)?.name || saved.title
        const { data } = await supabase.from('updates').insert({
          kind: 'new_deal', deal_id: saved.id, title: `The Family has a new opportunity: ${name}`,
          body: saved.summary || saved.title, published_at: new Date().toISOString(), notify: true
        }).select().single()
        if (data) return notify(data.id)
      },
      extra: (row) => <DealResponses dealId={row.id} />
    },
    {
      id: 'positions', title: 'Positions', table: 'positions', select: '*, members(full_name), deals(title, companies(name))', order: ['invested_at', false],
      columns: [
        { label: 'Investor', render: (r) => r.members?.full_name }, { label: 'Company', render: (r) => r.deals?.companies?.name },
        { label: 'Deal', render: (r) => r.deals?.title }, { label: 'Invested', render: (r) => money(r.amount_invested, false) },
        { label: 'Date', render: (r) => date(r.invested_at) }, { label: 'Status', render: (r) => r.status }
      ],
      fields: [
        { key: 'member_id', label: 'Investor', type: 'select', options: memberOpts, required: true },
        { key: 'deal_id', label: 'Deal', type: 'select', options: dealOpts, required: true },
        { key: 'amount_invested', label: 'Amount invested, USD (before fees)', type: 'money', required: true },
        { key: 'invested_at', label: 'Investment date', type: 'date', required: true },
        { key: 'status', label: 'Status', type: 'select', options: [['active', 'Active'], ['exited', 'Exited']], required: true },
        { key: 'exit_proceeds', label: 'Exit proceeds, USD (if exited)', type: 'money' },
        { key: 'notes', label: 'Internal notes', type: 'textarea' }
      ],
      defaults: { status: 'active', invested_at: new Date().toISOString().slice(0, 10) }
    },
    {
      id: 'updates', title: 'Intel', table: 'updates', select: '*, companies(name), deals(title)', order: ['created_at', false],
      columns: [
        { label: 'Title', render: (r) => r.title }, { label: 'Type', render: (r) => r.kind },
        { label: 'About', render: (r) => r.companies?.name || r.deals?.title || 'Everyone' },
        { label: 'Published', render: (r) => r.published_at ? date(r.published_at) : 'draft' }
      ],
      fields: [
        { key: 'kind', label: 'Type', type: 'select', options: [['company_update', 'Company update'], ['announcement', 'Family announcement'], ['new_deal', 'New deal'], ['revaluation', 'Revaluation']], required: true },
        { key: 'company_id', label: 'Company (holders and those who see its deals get it)', type: 'select', options: companyOpts },
        { key: 'deal_id', label: 'Deal (optional)', type: 'select', options: dealOpts },
        { key: 'title', label: 'Title', type: 'text', required: true },
        { key: 'body', label: 'Text', type: 'textarea' },
        { key: 'published_at', label: 'Published', type: 'publish' },
        { key: 'notify', label: 'Send a notification when published', type: 'bool' }
      ],
      defaults: { kind: 'company_update', notify: true, published_at: null },
      afterSave: async (saved, prev) => {
        if (saved.notify && saved.published_at && !prev?.published_at) return notify(saved.id)
      }
    },
    {
      id: 'events', title: 'Events', table: 'events', select: '*', order: ['starts_at', false],
      columns: [
        { label: 'Event', render: (r) => r.title }, { label: 'When', render: (r) => date(r.starts_at, true) },
        { label: 'Where', render: (r) => r.location || '—' }, { label: 'Open to', render: (r) => RANK_LABEL[r.min_rank] + '+' }
      ],
      fields: [
        { key: 'title', label: 'Title', type: 'text', required: true },
        { key: 'starts_at', label: 'Starts', type: 'datetime', required: true },
        { key: 'location', label: 'Location', type: 'text' },
        { key: 'min_rank', label: 'Open to rank and above', type: 'select', options: rankOpts, required: true },
        { key: 'description', label: 'Description', type: 'textarea' }
      ],
      defaults: { min_rank: 'associate' },
      extra: (row) => <EventRsvps eventId={row.id} />
    }
  ], [lists])

  const sec = sections.find((s) => s.id === tab)!
  return (
    <div className="admin">
      <div className="topbar">
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14 }}><BrandLogo h={34} /><span className="eyebrow" style={{ letterSpacing: '.2em' }}>admin</span></div>
        <button className="btn small" onClick={() => { refreshApp(); onExit() }}>← Back to app</button>
      </div>
      <div className="admin-tabs">
        {sections.map((s) => <button key={s.id} className={`btn small ${tab === s.id ? 'on' : ''}`} onClick={() => setTab(s.id)}>{s.title}</button>)}
        <button className="btn small ghost" onClick={async () => {
          const { data, error } = await supabase.rpc('admin_recompute_achievements')
          alert(error ? error.message : `Achievements recalculated: ${data} new`)
        }}>↻ Achievements</button>
      </div>
      <SectionView key={sec.id} sec={sec} onChanged={loadLists} />
    </div>
  )
}

function SectionView({ sec, onChanged }: { sec: Section; onChanged: () => void }) {
  const [rows, setRows] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [edit, setEdit] = useState<any | null>(null)
  const [q, setQ] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase.from(sec.table).select(sec.select).order(sec.order[0], { ascending: sec.order[1] })
    if (error) alert(error.message)
    setRows(data || []); setLoading(false)
  }, [sec])
  useEffect(() => { load() }, [load])
  const shown = rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <input className="input" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn primary" onClick={() => setEdit({ ...sec.defaults })}>+ New</button>
      </div>
      <div className="tbl-wrap">
        {loading ? <div className="spinner" /> : (
          <table className="tbl">
            <thead><tr>{sec.columns.map((c) => <th key={c.label}>{c.label}</th>)}</tr></thead>
            <tbody>
              {shown.map((r) => <tr key={r.id} onClick={() => setEdit(r)}>{sec.columns.map((c) => <td key={c.label}>{c.render(r)}</td>)}</tr>)}
              {!shown.length && <tr><td colSpan={sec.columns.length} className="muted" style={{ textAlign: 'center', padding: 30 }}>Nothing yet</td></tr>}
            </tbody>
          </table>
        )}
      </div>
      {edit && <EditForm sec={sec} row={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); onChanged() }} />}
    </>
  )
}

function EditForm({ sec, row, onClose, onSaved }: { sec: Section; row: any; onClose: () => void; onSaved: () => void }) {
  const isNew = !row.id
  const [form, setForm] = useState<any>(() => Object.fromEntries(sec.fields.map((f) => [f.key, toInput(f, row[f.key])])))
  const [busy, setBusy] = useState(false)
  const set = (k: string, v: any) => setForm((s: any) => ({ ...s, [k]: v }))

  async function save() {
    for (const f of sec.fields) if (f.required && (form[f.key] === '' || form[f.key] == null)) { alert(`${f.label} is required`); return }
    setBusy(true)
    const payload: any = {}
    for (const f of sec.fields) if (!f.key.startsWith('_')) payload[f.key] = fromInput(f, form[f.key], row[f.key])
    const q = isNew ? supabase.from(sec.table).insert(payload).select().single() : supabase.from(sec.table).update(payload).eq('id', row.id).select().single()
    const { data, error } = await q
    if (error) { setBusy(false); alert(error.message.includes('duplicate') ? 'This already exists (duplicate email or ID).' : error.message); return }
    let msg: string | void = undefined
    if (sec.afterSave) msg = await sec.afterSave(data, isNew ? null : row, form)
    setBusy(false)
    if (msg) alert(`Saved — ${msg}`)
    onSaved()
  }
  async function remove() {
    if (!confirm('Delete this permanently? This cannot be undone.')) return
    const { error } = await supabase.from(sec.table).delete().eq('id', row.id)
    if (error) { alert(error.message.includes('foreign key') ? 'Cannot delete: other records depend on it (e.g. positions in this deal).' : error.message); return }
    onSaved()
  }
  return (
    <Sheet onClose={onClose}>
      <h1 style={{ fontSize: 28 }}>{isNew ? `New · ${sec.title}` : `Edit · ${sec.title}`}</h1>
      <div className="grid2">
        {sec.fields.map((f) => (
          f.type === 'bool' || f.type === 'publish' ? (
            <label key={f.key} className="check" style={{ gridColumn: '1 / -1' }}>
              <input type="checkbox" checked={!!form[f.key]} onChange={(e) => set(f.key, e.target.checked)} /> <span>{f.label}</span>
            </label>
          ) : (
            <label key={f.key} className="f" style={f.type === 'textarea' ? { gridColumn: '1 / -1' } : undefined}>
              <span>{f.label}{f.required ? ' *' : ''}</span>
              {f.type === 'select' ? (
                <select className="input" value={form[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)}>
                  <option value="">—</option>
                  {f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea className="input" value={form[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />
              ) : (
                <input className="input num" value={form[f.key] ?? ''}
                  type={f.type === 'date' ? 'date' : f.type === 'datetime' ? 'datetime-local' : 'text'}
                  inputMode={['number', 'money', 'percent'].includes(f.type) ? 'decimal' : undefined}
                  onChange={(e) => set(f.key, e.target.value)} />
              )}
              {f.type === 'money' && form[f.key] && <small className="faint">{money(Number(String(form[f.key]).replace(/[^\d.]/g, '')))}</small>}
              {f.hint && <small className="faint" style={{ display: 'block', marginTop: 4 }}>{f.hint}</small>}
            </label>
          )
        ))}
      </div>
      <div className="btns" style={{ marginTop: 8 }}>
        {!isNew && <button className="btn danger" onClick={remove} disabled={busy}>Delete</button>}
        <button className="btn primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
      {!isNew && sec.extra && <div style={{ marginTop: 24 }}>{sec.extra(row, () => {})}</div>}
    </Sheet>
  )
}

function DealResponses({ dealId }: { dealId: string }) {
  const [rows, setRows] = useState<any[]>([])
  useEffect(() => { supabase.from('deal_responses').select('response, indicative_amount, updated_at, members(full_name, email)').eq('deal_id', dealId).then(({ data }) => setRows(data || [])) }, [dealId])
  const total = rows.filter((r) => r.response === 'in').reduce((a, r) => a + Number(r.indicative_amount || 0), 0)
  return (
    <div className="card">
      <div className="eyebrow">Responses · indicated {money(total, false)}</div>
      {rows.map((r, i) => <div key={i} className="kv"><span>{r.members?.full_name}</span><span>{r.response === 'in' ? `I'm in${r.indicative_amount ? ' · ' + money(r.indicative_amount, false) : ''}` : r.response}</span></div>)}
      {!rows.length && <div className="muted" style={{ marginTop: 8 }}>No responses yet.</div>}
    </div>
  )
}

function EventRsvps({ eventId }: { eventId: string }) {
  const [rows, setRows] = useState<any[]>([])
  const load = useCallback(() => { supabase.from('event_rsvps').select('member_id, status, attended, members(full_name)').eq('event_id', eventId).then(({ data }) => setRows(data || [])) }, [eventId])
  useEffect(() => { load() }, [load])
  return (
    <div className="card">
      <div className="eyebrow">RSVPs · tick who attended (gives "Sunday Dinner")</div>
      {rows.map((r) => (
        <label key={r.member_id} className="kv" style={{ cursor: 'pointer' }}>
          <span>{r.members?.full_name} · {r.status}</span>
          <input type="checkbox" checked={r.attended} onChange={async (e) => {
            await supabase.from('event_rsvps').update({ attended: e.target.checked }).eq('event_id', eventId).eq('member_id', r.member_id); load()
          }} />
        </label>
      ))}
      {!rows.length && <div className="muted" style={{ marginTop: 8 }}>No RSVPs yet.</div>}
    </div>
  )
}
