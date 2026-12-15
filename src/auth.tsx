import { useState } from 'react'
import { supabase } from './supabase'

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isMobile = () => isIOS() || /android/i.test(navigator.userAgent)

function Brand() {
  return (
    <div style={{ marginBottom: 36 }}>
      <div className="wordmark" style={{ fontSize: 30 }}><b>[</b>LOWKEY<b>]</b></div>
      <div className="eyebrow" style={{ marginTop: 10 }}>Private network · By invitation only</div>
    </div>
  )
}

export function Login() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [stage, setStage] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault()
    setBusy(true); setErr(null)
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true, emailRedirectTo: window.location.origin } })
    setBusy(false)
    if (error) {
      const m = error.message.toLowerCase()
      if (m.includes('database error') || m.includes('not invited')) setErr('This email is not on the list. Lowkey is invitation only — ask the person who invited you.')
      else if (m.includes('rate') || m.includes('security purposes')) setErr('Too many attempts. Please wait a minute and try again.')
      else setErr(error.message)
      return
    }
    setStage('code')
  }

  async function verify(e?: React.FormEvent) {
    e?.preventDefault()
    setBusy(true); setErr(null)
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setErr('That code did not work. Check the latest email or request a new code.')
  }

  return (
    <div className="center">
      <Brand />
      {stage === 'email' ? (
        <form onSubmit={sendCode}>
          <h1>Welcome to the Family</h1>
          <p className="muted" style={{ marginBottom: 24 }}>Enter the email you were invited with. We will send you a one-time code.</p>
          <input className="input" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button className="btn primary block" style={{ marginTop: 14 }} disabled={busy || !email.includes('@')}>{busy ? 'Sending…' : 'Send code'}</button>
        </form>
      ) : (
        <form onSubmit={verify}>
          <h1>Check your email</h1>
          <p className="muted" style={{ marginBottom: 24 }}>We sent a code to <b style={{ color: 'var(--text)' }}>{email}</b>. Enter it below{isStandalone() ? '' : ', or just tap the link in the email'}.</p>
          <input className="input code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="••••••" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus />
          <button className="btn primary block" style={{ marginTop: 14 }} disabled={busy || code.length < 6}>{busy ? 'Checking…' : 'Enter'}</button>
          <div className="btns" style={{ marginTop: 10 }}>
            <button type="button" className="btn ghost small" onClick={() => { setStage('email'); setCode('') }}>Change email</button>
            <button type="button" className="btn ghost small" onClick={() => sendCode()} disabled={busy}>Resend code</button>
          </div>
        </form>
      )}
      {err && <p className="neg" style={{ marginTop: 16, fontSize: 14 }}>{err}</p>}
    </div>
  )
}

export function InstallGuide({ onSkip }: { onSkip: () => void }) {
  const ios = isIOS()
  return (
    <div className="center">
      <Brand />
      <h1>Add Lowkey to your Home Screen</h1>
      <p className="muted">It opens full-screen like a regular app and lets us notify you about new deals and portfolio news.</p>
      {ios ? (
        <>
          <div className="step"><div className="n">1</div><div>Open this page in <b>Safari</b>.</div></div>
          <div className="step"><div className="n">2</div><div>Tap the <b>Share</b> button <span className="muted">(square with an arrow)</span>.</div></div>
          <div className="step"><div className="n">3</div><div>Choose <b>Add to Home Screen</b>, then open Lowkey from the new icon.</div></div>
        </>
      ) : (
        <>
          <div className="step"><div className="n">1</div><div>Open the browser menu <b>⋮</b> in Chrome.</div></div>
          <div className="step"><div className="n">2</div><div>Tap <b>Install app</b> or <b>Add to Home screen</b>.</div></div>
          <div className="step"><div className="n">3</div><div>Open Lowkey from the new icon.</div></div>
        </>
      )}
      <button className="btn ghost block" style={{ marginTop: 20 }} onClick={onSkip}>Continue in the browser</button>
    </div>
  )
}
