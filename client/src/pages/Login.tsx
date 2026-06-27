import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../lib/api'
import { saveAuth } from '../lib/auth'
import { T } from '../lib/theme'

type Role = 'parent' | 'teacher'
type Mode = 'login' | 'register'

export default function Login() {
  const navigate = useNavigate()
  const [role, setRole] = useState<Role>('parent')
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const body = mode === 'register'
        ? { name, email, password, role }
        : { email, password }
      const data = await apiFetch(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(body) })
      saveAuth(data.token, data.user)
      navigate(data.user.role === 'teacher' ? '/teacher' : '/parent')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>🌱</div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.02em' }}>TinyLeap</h1>
          <p style={{ color: '#94a3b8', fontSize: 14, marginTop: 6 }}>Daycare management — thoughtfully built</p>
        </div>

        {/* Card */}
        <div style={{ ...T.card, padding: 28 }}>
          {/* Role switcher */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 24, background: 'rgba(0,0,0,0.2)', borderRadius: 10, padding: 4 }}>
            {(['parent', 'teacher'] as Role[]).map(r => (
              <button key={r} onClick={() => setRole(r)}
                style={{ flex: 1, padding: '8px 0', borderRadius: 7, cursor: 'pointer', border: 'none', fontSize: 13, fontWeight: 600, transition: 'all 0.15s',
                  background: role === r ? 'linear-gradient(135deg, #7c3aed, #0d9488)' : 'transparent',
                  color: role === r ? '#fff' : '#94a3b8' }}>
                {r === 'parent' ? '👨‍👩‍👧 Parent' : '👩‍🏫 Teacher'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'register' && (
              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 5, fontWeight: 500 }}>Full name</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Jamie Morgan"
                  style={T.input} />
              </div>
            )}
            <div>
              <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 5, fontWeight: 500 }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                style={T.input} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 5, fontWeight: 500 }}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••"
                style={T.input} />
            </div>

            {error && (
              <p style={{ fontSize: 13, color: '#fca5a5', background: 'rgba(239,68,68,0.1)', padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(239,68,68,0.2)' }}>
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} style={{ ...T.btnPrimary, padding: '12px 0', width: '100%', fontSize: 15, marginTop: 4 }}>
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p style={{ marginTop: 20, fontSize: 13, color: '#64748b', textAlign: 'center' }}>
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              style={{ background: 'none', border: 'none', color: '#a78bfa', cursor: 'pointer', textDecoration: 'underline', fontSize: 13 }}>
              {mode === 'login' ? 'Register' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
