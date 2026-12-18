import { useState } from 'react'
import { Activity, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react'
import { apiFetch } from './api'

const titles = {
  login: ['Welcome back.', 'Sign in to pick up where you left off.'],
  register: ['Make room to grow.', 'Create your FitGear account and get moving.'],
  forgot: ['Reset your password.', 'We’ll send a secure link if there’s an account for that email.'],
  reset: ['Choose a new password.', 'Make it strong, memorable, and yours.'],
}

export default function AuthPage({ type, onNavigate }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [resetUrl, setResetUrl] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showResetSuccess, setShowResetSuccess] = useState(false)
  const resetParams = new URLSearchParams(window.location.search)
  const uid = resetParams.get('uid')
  const token = resetParams.get('token')
  const page = titles[type] ? type : 'login'
  const [title, description] = titles[page]
  const navigate = (path) => onNavigate(path)

  async function finishSignIn(username, accountPassword) {
    await apiFetch('/api/users/login/', { method: 'POST', body: JSON.stringify({ username, password: accountPassword }) })
    const account = await apiFetch('/api/users/me/')
    let guestCart = []
    try { guestCart = JSON.parse(sessionStorage.getItem('fitgear_guest_cart') || '[]') } catch {}
    if (account.user_type === 'customer') {
      for (const item of guestCart) {
        for (let i = 0; i < Number(item.quantity || 1); i++) {
          await apiFetch('/api/cart/add/', { method: 'POST', body: JSON.stringify({ product_id: item.product_id || item.product }) })
        }
      }
    }
    sessionStorage.removeItem('fitgear_guest_cart')
    navigate('/')
  }

  async function submit(event) {
    event.preventDefault()
    setError(''); setMessage(''); setBusy(true)
    const form = new FormData(event.currentTarget)
    try {
      if (page === 'login') {
        await finishSignIn(form.get('username'), form.get('password'))
      } else if (page === 'register') {
        if (password !== confirmPassword) throw new Error('The passwords do not match.')
        const details = { username: form.get('username'), email: form.get('email'), password }
        await apiFetch('/api/users/register/', { method: 'POST', body: JSON.stringify(details) })
        await finishSignIn(details.username, password)
      } else if (page === 'forgot') {
        const response = await apiFetch('/api/users/password-reset/', { method: 'POST', body: JSON.stringify({ email: form.get('email') }) })
        setMessage(response.detail)
        setResetUrl(response.debug_reset_url || '')
      } else {
        if (password !== confirmPassword) throw new Error('The passwords do not match.')
        const response = await apiFetch('/api/users/password-reset/confirm/', { method: 'POST', body: JSON.stringify({ uid, token, password }) })
        setMessage(response.detail); setShowResetSuccess(true)
      }
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return <main className="auth-page">
    <section className="auth-visual" aria-label="FitGear strength equipment">
      <a className="brand auth-brand" href="/" onClick={e => { e.preventDefault(); navigate('/') }}><span className="brand-mark"><Activity size={19}/></span> fitgear<span className="brand-dot">.</span></a>
      <div className="auth-visual-copy"><span className="auth-kicker">BUILT FOR THE WORK YOU PUT IN</span><h1>Show up.<br/><em>Go further.</em></h1><p>Find the gear that helps you keep your promises to yourself.</p></div>
      <div className="auth-visual-foot"><span>TRAIN WITH INTENT</span><span>FITGEAR / 026</span></div>
    </section>
    <section className="auth-content">
      <a className="auth-back" href="/" onClick={e => { e.preventDefault(); navigate('/') }}><ArrowLeft size={15}/> Back to shop</a>
      <div className="auth-form-wrap">
        <div className="eyebrow dark"><span className="eyebrow-line"/> YOUR FITGEAR ACCOUNT</div>
        <h2>{showResetSuccess ? 'You’re all set.' : title}</h2>
        <p className="auth-description">{showResetSuccess ? 'Your password has been updated. Sign in with the new one.' : description}</p>

        {!showResetSuccess && <form className="auth-form" onSubmit={submit}>
          {page === 'login' && <>
            <label>Username<input name="username" required autoComplete="username" autoFocus/></label>
            <label>Password<input name="password" type="password" required autoComplete="current-password"/></label>
            <div className="auth-inline"><span>Secure sign in</span><button type="button" onClick={() => navigate('/forgot-password')}>Forgot password?</button></div>
          </>}
          {page === 'register' && <>
            <label>Username<input name="username" required autoComplete="username" autoFocus minLength="3"/></label>
            <label>Email address<input name="email" type="email" required autoComplete="email"/></label>
            <p className="auth-hint">New accounts are customer accounts. Teja manages the FitGear store.</p>
            <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength="8" autoComplete="new-password"/></label>
            <label>Confirm password<input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required minLength="8" autoComplete="new-password"/></label>
            <small className="auth-hint">Use at least 8 characters.</small>
          </>}
          {page === 'forgot' && <label>Email address<input name="email" type="email" required autoComplete="email" autoFocus/></label>}
          {page === 'reset' && <>
            {uid && token ? <>
              <label>New password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength="8" autoComplete="new-password" autoFocus/></label>
              <label>Confirm new password<input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required minLength="8" autoComplete="new-password"/></label>
            </> : <div className="auth-alert error">This reset link is incomplete. <a href="/forgot-password" onClick={e => { e.preventDefault(); navigate('/forgot-password') }}>Request a fresh link</a>.</div>}
          </>}

          {error && <div className="auth-alert error" role="alert">{error}</div>}
          {message && <div className="auth-alert success" role="status"><CheckCircle2 size={17}/><span>{message}</span></div>}
          {resetUrl && <a className="dev-reset-link" href={resetUrl} onClick={e => { e.preventDefault(); const link = new URL(resetUrl); navigate(link.pathname + link.search) }}>Open your local reset link <ArrowRight size={14}/></a>}
          {(page !== 'reset' || (uid && token)) && <button className="button button-dark full auth-submit" disabled={busy}>{busy ? 'One moment…' : page === 'login' ? 'Sign in' : page === 'register' ? 'Create account' : page === 'forgot' ? 'Send reset link' : 'Save new password'}<ArrowRight size={16}/></button>}
        </form>}

        {showResetSuccess && <button className="button button-dark full auth-submit" onClick={() => navigate('/login')}>Go to sign in <ArrowRight size={16}/></button>}
        {page === 'login' && <p className="auth-switch">First time here? <a href="/register" onClick={e => { e.preventDefault(); navigate('/register') }}>Create an account</a></p>}
        {page === 'register' && <p className="auth-switch">Already have an account? <a href="/login" onClick={e => { e.preventDefault(); navigate('/login') }}>Sign in</a></p>}
        {(page === 'forgot' || page === 'reset') && <p className="auth-switch"><a href="/login" onClick={e => { e.preventDefault(); navigate('/login') }}>Back to sign in</a></p>}
        {page === 'forgot' && <p className="auth-dev-note">For this local demo, the reset link also appears here when the email belongs to an account.</p>}
      </div>
      <div className="auth-content-foot">© 2026 FITGEAR CO. · MADE FOR THE LONG RUN.</div>
    </section>
  </main>
}
