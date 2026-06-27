import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../../lib/api'
import { clearAuth, getUser } from '../../lib/auth'
import { T } from '../../lib/theme'

interface PendingChild {
  id: number; name: string; dob: string; parent_name: string; parent_email: string; allergies: string; medical_conditions: string
}
interface Child {
  id: number; name: string; dob: string; classroom: string
}
interface AttendanceRecord {
  child_id: number; status: 'present' | 'absent'
}

function getAge(dob: string) {
  const b = new Date(dob), n = new Date()
  const m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth()
  return `${Math.floor(m / 12)}y ${m % 12}m`
}
function todayStr() { return new Date().toISOString().split('T')[0] }

const AVATAR_COLORS = ['#7c3aed','#0d9488','#1d4ed8','#b45309','#be185d','#065f46']
const AVATAR_BG = ['rgba(124,58,237,0.2)','rgba(13,148,136,0.2)','rgba(29,78,216,0.2)','rgba(180,83,9,0.2)','rgba(190,24,93,0.2)','rgba(6,95,70,0.2)']

export default function TeacherDashboard() {
  const navigate = useNavigate()
  const user = getUser()
  const today = todayStr()

  const [children, setChildren] = useState<Child[]>([])
  const [attendance, setAttendance] = useState<Record<number, 'present' | 'absent'>>({})
  const [pending, setPending] = useState<PendingChild[]>([])
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteLink, setInviteLink] = useState('')
  const [inviteError, setInviteError] = useState('')
  const [loading, setLoading] = useState(true)
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    Promise.all([
      apiFetch('/children'),
      apiFetch(`/attendance/${today}`),
      apiFetch('/enrollment/pending'),
      apiFetch('/messages/unread/count'),
    ]).then(([kids, att, pend, u]) => {
      setUnread(u.count)
      setChildren(kids)
      const map: Record<number, 'present' | 'absent'> = {}
      att.forEach((r: AttendanceRecord) => { map[r.child_id] = r.status })
      setAttendance(map)
      setPending(pend)
    }).finally(() => setLoading(false))
  }, [])

  async function markAttendance(childId: number, status: 'present' | 'absent') {
    await apiFetch('/attendance', { method: 'POST', body: JSON.stringify({ child_id: childId, date: today, status }) })
    setAttendance(prev => ({ ...prev, [childId]: status }))
  }

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault()
    setInviteError('')
    try {
      const data = await apiFetch('/invites', { method: 'POST', body: JSON.stringify({ parent_email: inviteEmail }) })
      setInviteLink(data.link)
    } catch (e: any) { setInviteError(e.message) }
  }

  async function approveChild(childId: number) {
    await apiFetch(`/enrollment/approve/${childId}`, { method: 'POST' })
    setPending(prev => prev.filter(p => p.id !== childId))
    setChildren(await apiFetch('/children'))
  }

  function logout() { clearAuth(); navigate('/login') }

  const presentCount = Object.values(attendance).filter(s => s === 'present').length
  const absentCount = Object.values(attendance).filter(s => s === 'absent').length

  const NavBtn = ({ label, path, emoji }: { label: string; path: string; emoji: string }) => (
    <button onClick={() => navigate(path)} style={T.btnGhost}>{emoji} {label}</button>
  )

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Sticky nav */}
      <div style={T.nav}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 20 }}>🌱</span>
          <span style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>TinyLeap</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={() => navigate('/teacher/checkin')}
            style={{ ...T.btnSuccess, padding: '7px 16px' }}>✓ Check-In</button>
          <NavBtn emoji="📋" label="Planner" path="/teacher/planner" />
          <NavBtn emoji="🍽️" label="Meals" path="/teacher/meal-log" />
          <NavBtn emoji="📷" label="Gallery" path="/teacher/gallery" />
          <NavBtn emoji="📅" label="Calendar" path="/teacher/calendar" />
          <NavBtn emoji="💰" label="Fees" path="/teacher/fees" />
          <button onClick={() => navigate('/teacher/mailbox')} style={{ ...T.btnGhost, position: 'relative' }}>
            💬 Mailbox
            {unread > 0 && <span style={{ marginLeft: 6, fontSize: 11, background: '#ef4444', color: '#fff', borderRadius: 99, padding: '1px 6px' }}>{unread}</span>}
          </button>
          <span style={{ fontSize: 12, color: '#64748b', marginLeft: 4 }}>{user?.name}</span>
          <button onClick={logout} style={T.btnGhost}>Sign out</button>
        </div>
      </div>

      <div style={{ maxWidth: 980, margin: '0 auto', padding: '0 24px 40px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f1f5f9' }}>Sunflower Room ☀️</h2>
            <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>{today} · {children.length} children enrolled</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {pending.length > 0 && (
              <span style={{ padding: '8px 14px', background: 'rgba(251,191,36,0.15)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.3)', borderRadius: 8, fontSize: 13, fontWeight: 600 }}>
                {pending.length} pending approval{pending.length > 1 ? 's' : ''}
              </span>
            )}
            <button onClick={() => { setShowInvite(!showInvite); setInviteLink('') }} style={T.btnPrimary}>
              + Invite parent
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Present', value: presentCount, color: '#4ade80', bg: 'rgba(34,197,94,0.12)', border: 'rgba(34,197,94,0.25)' },
            { label: 'Absent', value: absentCount, color: '#fca5a5', bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.25)' },
            { label: 'Not marked', value: children.length - presentCount - absentCount, color: '#94a3b8', bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.1)' },
          ].map(s => (
            <div key={s.label} style={{ flex: 1, padding: '16px 20px', background: s.bg, border: `1px solid ${s.border}`, borderRadius: 12, textAlign: 'center', backdropFilter: 'blur(10px)' }}>
              <div style={{ fontSize: 32, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 12, color: s.color, marginTop: 3, opacity: 0.8 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Invite form */}
        {showInvite && (
          <div style={{ ...T.card, marginBottom: 20 }}>
            {!inviteLink ? (
              <form onSubmit={sendInvite} style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: 12, color: '#94a3b8', marginBottom: 5 }}>Parent's email address</label>
                  <input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="parent@example.com" type="email" style={T.input} />
                </div>
                <button type="submit" style={T.btnPrimary}>Generate link</button>
                <button type="button" onClick={() => setShowInvite(false)} style={T.btnGhost}>Cancel</button>
                {inviteError && <p style={{ color: '#fca5a5', fontSize: 13 }}>{inviteError}</p>}
              </form>
            ) : (
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: '#4ade80' }}>✓ Invite link ready — copy and send via WhatsApp or text:</p>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input readOnly value={inviteLink} style={{ ...T.input, flex: 1 }} />
                  <button onClick={() => navigator.clipboard.writeText(inviteLink)} style={T.btnPrimary}>Copy</button>
                </div>
                <p style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>Parent opens this link, creates their account and fills in their child's profile. You'll see it here for approval.</p>
                <button onClick={() => { setShowInvite(false); setInviteLink(''); setInviteEmail('') }} style={{ ...T.btnGhost, marginTop: 12 }}>Done</button>
              </div>
            )}
          </div>
        )}

        {/* Pending approvals */}
        {pending.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 14, color: '#94a3b8', fontWeight: 600, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pending approvals</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {pending.map(p => (
                <div key={p.id} style={{ ...T.cardFlush, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 0 }}>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 15, color: '#f1f5f9' }}>{p.name}</p>
                    <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>Parent: {p.parent_name} · {p.parent_email}</p>
                    {p.allergies && <p style={{ fontSize: 12, color: '#fbbf24', marginTop: 4 }}>⚠ Allergies: {p.allergies}</p>}
                    {p.medical_conditions && <p style={{ fontSize: 12, color: '#fbbf24' }}>⚠ Medical: {p.medical_conditions}</p>}
                  </div>
                  <button onClick={() => approveChild(p.id)} style={{ ...T.btnSuccess, flexShrink: 0 }}>Approve</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Children grid */}
        <h3 style={{ fontSize: 14, color: '#94a3b8', fontWeight: 600, marginBottom: 14, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Children</h3>
        {loading ? (
          <p style={{ color: '#64748b' }}>Loading...</p>
        ) : children.length === 0 ? (
          <div style={{ ...T.card, textAlign: 'center', padding: 48 }}>
            <p style={{ color: '#64748b', marginBottom: 12 }}>No children yet. Invite a parent to get started.</p>
            <button onClick={() => setShowInvite(true)} style={T.btnPrimary}>Add your first child</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
            {children.map(child => {
              const att = attendance[child.id]
              const idx = child.id % AVATAR_COLORS.length
              return (
                <div key={child.id} onClick={() => navigate(`/teacher/child/${child.id}`)}
                  style={{ ...T.cardFlush, cursor: 'pointer', textAlign: 'center', position: 'relative', marginBottom: 0, padding: 18, transition: 'transform 0.15s', ':hover': { transform: 'translateY(-2px)' } as any }}>
                  {/* Attendance dot */}
                  {att && (
                    <div style={{ position: 'absolute', top: 12, right: 12, width: 9, height: 9, borderRadius: '50%',
                      background: att === 'present' ? '#4ade80' : '#f87171',
                      boxShadow: `0 0 6px ${att === 'present' ? '#4ade80' : '#f87171'}` }} />
                  )}
                  {/* Avatar */}
                  <div style={{ width: 60, height: 60, borderRadius: '50%', background: AVATAR_BG[idx], border: `2px solid ${AVATAR_COLORS[idx]}40`,
                    margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 22, fontWeight: 700, color: AVATAR_COLORS[idx] }}>
                    {child.name[0].toUpperCase()}
                  </div>
                  <p style={{ fontWeight: 600, fontSize: 14, color: '#f1f5f9', marginBottom: 2 }}>{child.name.split(' ')[0]}</p>
                  <p style={{ fontSize: 11, color: '#64748b' }}>{getAge(child.dob)}</p>
                  {/* Quick attendance */}
                  <div style={{ display: 'flex', gap: 4, marginTop: 10 }}>
                    {(['present', 'absent'] as const).map(s => (
                      <button key={s} onClick={e => { e.stopPropagation(); markAttendance(child.id, s) }}
                        style={{ flex: 1, padding: '5px 0', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontWeight: 500,
                          border: 'none',
                          background: att === s
                            ? s === 'present' ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)'
                            : 'rgba(255,255,255,0.06)',
                          color: att === s
                            ? s === 'present' ? '#4ade80' : '#fca5a5'
                            : '#64748b' }}>
                        {s === 'present' ? '✓' : '✗'}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
