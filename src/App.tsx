import { useEffect, useState } from 'react'
import { useStore } from './store'
import { Login, InstallGuide, isMobile, isStandalone } from './auth'
import { Home, Portfolio, Table, Intel, Life, Profile, type Tab } from './screens'
import { Admin } from './admin'
import { TabIcon, BrandLogo } from './ui'
import { isAdmin } from './format'
import { supabase } from './supabase'

const TABS: { id: Tab; label: string; icon: JSX.Element }[] = [
  { id: 'home', label: 'Home', icon: TabIcon.home },
  { id: 'portfolio', label: 'Portfolio', icon: TabIcon.portfolio },
  { id: 'table', label: 'The Table', icon: TabIcon.table },
  { id: 'intel', label: 'Intel', icon: TabIcon.intel },
  { id: 'life', label: 'Life', icon: TabIcon.life }
]

export default function App() {
  const { session, ready, member, error, loading } = useStore()
  const [tab, setTab] = useState<Tab>(() => { const t = new URLSearchParams(location.search).get('tab'); return (['home','portfolio','table','intel','life','profile'].includes(t || '') ? t : 'home') as Tab })
  const [admin, setAdmin] = useState(() => location.hash === '#/admin')
  const [skipInstall, setSkipInstall] = useState(() => { try { return localStorage.getItem('lk-skip-install') === '1' } catch { return false } })

  useEffect(() => { window.scrollTo(0, 0) }, [tab, admin])
  useEffect(() => { history.replaceState(null, '', admin ? '#/admin' : '/') }, [admin])

  if (!ready) return <Splash />
  if (!session) {
    if (isMobile() && !isStandalone() && !skipInstall)
      return <InstallGuide onSkip={() => { try { localStorage.setItem('lk-skip-install', '1') } catch {} ; setSkipInstall(true) }} />
    return <Login />
  }
  if (error === 'not_member') return (
    <div className="center"><h1>Not on the list</h1><p className="muted">This account is not a member of the Family.</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button></div>
  )
  if (error) return (
    <div className="center"><h1>Connection problem</h1><p className="muted">{error}</p>
      <button className="btn" onClick={() => location.reload()}>Try again</button></div>
  )
  if (!member) return <Splash />

  if (admin && isAdmin(member.rank)) return <Admin onExit={() => setAdmin(false)} />

  const go = (t: Tab) => setTab(t)
  return (
    <>
      <div className="shell">
        {tab === 'home' && <Home go={go} />}
        {tab === 'portfolio' && <Portfolio go={go} />}
        {tab === 'table' && <Table go={go} />}
        {tab === 'intel' && <Intel go={go} />}
        {tab === 'life' && <Life go={go} />}
        {tab === 'profile' && <Profile go={go} openAdmin={() => setAdmin(true)} />}
      </div>
      <div className="tabbar"><nav>
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.icon}<span>{t.label}</span></button>
        ))}
      </nav></div>
    </>
  )
}

function Splash() {
  return <div className="splash"><BrandLogo h={72} /></div>
}
