import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../../lib/api'
import { T } from '../../lib/theme'

interface Child {
  id: number
  name: string
  nickname: string
  dob: string
  allergies: string
  parents: { id: number; name: string }[]
  authorizedPickups: { name: string; relationship: string; phone: string }[]
}

interface Checkin {
  child_id: number
  checkin_time: string | null
  checkin_by: string | null
  checkout_time: string | null
  checkout_by: string | null
}

interface ModalState {
  child: Child
  mode: 'checkin' | 'checkout'
}

function fmtTime(iso: string | null) {
  if (!iso) return null
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

function todayStr() { return new Date().toISOString().split('T')[0] }

const COLORS = ['#ede9fe', '#dcfce7', '#dbeafe', '#fef9c3', '#fee2e2', '#fce7f3', '#fff7ed']
const TEXT_COLORS = ['#5b21b6', '#15803d', '#1e40af', '#854d0e', '#b91c1c', '#9d174d', '#9a3412']

export default function CheckInPage() {
  const navigate = useNavigate()
  const [children, setChildren] = useState<Child[]>([])
  const [checkins, setCheckins] = useState<Record<number, Checkin>>({})
  const [modal, setModal] = useState<ModalState | null>(null)
  const [selectedPerson, setSelectedPerson] = useState<{ name: string; type: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [confirming, setConfirming] = useState(false)

  const today = todayStr()

  useEffect(() => {
    Promise.all([
      apiFetch('/children'),
      apiFetch(`/checkins/today`),
    ]).then(([kids, ci]) => {
      // Fetch full child profiles (with parents + pickups)
      Promise.all(kids.map((k: any) => apiFetch(`/children/${k.id}`))).then(full => {
        setChildren(full)
        const map: Record<number, Checkin> = {}
        ci.forEach((c: Checkin) => { map[c.child_id] = c })
        setCheckins(map)
      })
    }).finally(() => setLoading(false))
  }, [])

  function openModal(child: Child, mode: 'checkin' | 'checkout') {
    setModal({ child, mode })
    setSelectedPerson(null)
  }

  function closeModal() {
    setModal(null)
    setSelectedPerson(null)
  }

  async function confirm() {
    if (!modal || !selectedPerson) return
    setConfirming(true)
    const endpoint = modal.mode === 'checkin' ? '/checkins/checkin' : '/checkins/checkout'
    const body = modal.mode === 'checkin'
      ? { child_id: modal.child.id, checkin_by: selectedPerson.name, checkin_by_type: selectedPerson.type }
      : { child_id: modal.child.id, checkout_by: selectedPerson.name, checkout_by_type: selectedPerson.type }

    const updated = await apiFetch(endpoint, { method: 'POST', body: JSON.stringify(body) })
    setCheckins(prev => ({ ...prev, [modal.child.id]: updated }))
    setConfirming(false)
    closeModal()
  }

  function getDropoffOptions(child: Child) {
    const opts: { label: string; name: string; type: string }[] = []
    if (child.parents[0]) opts.push({ label: `${child.parents[0].name} (Parent 1)`, name: child.parents[0].name, type: 'parent1' })
    if (child.parents[1]) opts.push({ label: `${child.parents[1].name} (Parent 2)`, name: child.parents[1].name, type: 'parent2' })
    child.authorizedPickups.forEach(p => opts.push({ label: `${p.name} (${p.relationship})`, name: p.name, type: 'authorized_pickup' }))
    opts.push({ label: 'Other authorized person', name: 'Other', type: 'other' })
    return opts
  }

  const presentCount = Object.values(checkins).filter(c => c.checkin_time && !c.checkout_time).length
  const checkedOutCount = Object.values(checkins).filter(c => c.checkout_time).length
  const notArrivedCount = children.length - presentCount - checkedOutCount

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ ...T.nav, gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/teacher')} style={T.btnGhost}>← Dashboard</button>
          <span style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>✓ Check-In</span>
        </div>
        <div style={{ display: 'flex', gap: 20, fontSize: 13, color: '#94a3b8' }}>
          <span>🟢 Present: <strong style={{ color: '#4ade80' }}>{presentCount}</strong></span>
          <span>🔴 Gone: <strong style={{ color: '#f87171' }}>{checkedOutCount}</strong></span>
          <span>⬜ Not arrived: <strong>{notArrivedCount}</strong></span>
          <span style={{ color: '#888' }}>{today}</span>
        </div>
      </div>

      {/* Grid */}
      <div style={{ padding: 24 }}>
        {loading ? (
          <p style={{ color: '#888', textAlign: 'center', marginTop: 60 }}>Loading children...</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
            {children.map((child, idx) => {
              const ci = checkins[child.id]
              const isIn = !!ci?.checkin_time && !ci?.checkout_time
              const isOut = !!ci?.checkout_time
              const bg = COLORS[idx % COLORS.length]
              const tc = TEXT_COLORS[idx % TEXT_COLORS.length]

              return (
                <div key={child.id} style={{ background: '#fff', borderRadius: 16, padding: 20, border: '2px solid', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  borderColor: isOut ? '#e5e7eb' : isIn ? '#86efac' : '#e5e7eb' }}>

                  {/* Avatar + name */}
                  <div style={{ textAlign: 'center', marginBottom: 14 }}>
                    <div style={{ width: 72, height: 72, borderRadius: '50%', background: bg, margin: '0 auto 10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700, color: tc, opacity: isOut ? 0.5 : 1 }}>
                      {child.name[0]}
                    </div>
                    <p style={{ fontWeight: 700, fontSize: 16, color: isOut ? '#aaa' : '#111' }}>{child.name}</p>
                    {child.nickname && <p style={{ fontSize: 12, color: '#888' }}>({child.nickname})</p>}
                    {child.allergies && <p style={{ fontSize: 11, color: '#b45309', marginTop: 4 }}>⚠ {child.allergies}</p>}
                  </div>

                  {/* Status + times */}
                  <div style={{ fontSize: 12, color: '#888', textAlign: 'center', marginBottom: 14, minHeight: 36 }}>
                    {!ci?.checkin_time && <span style={{ color: '#aaa' }}>Not yet arrived</span>}
                    {ci?.checkin_time && <div>
                      <span style={{ color: '#16a34a', fontWeight: 600 }}>✓ In {fmtTime(ci.checkin_time)}</span>
                      {ci.checkin_by && <div style={{ marginTop: 2 }}>{ci.checkin_by}</div>}
                    </div>}
                    {ci?.checkout_time && <div style={{ marginTop: 4 }}>
                      <span style={{ color: '#888' }}>Out {fmtTime(ci.checkout_time)}</span>
                      {ci.checkout_by && <div>{ci.checkout_by}</div>}
                    </div>}
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {!ci?.checkin_time && (
                      <button onClick={() => openModal(child, 'checkin')}
                        style={{ padding: '12px 0', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 15, fontWeight: 700 }}>
                        ✓ Check In
                      </button>
                    )}
                    {ci?.checkin_time && !ci?.checkout_time && (
                      <button onClick={() => openModal(child, 'checkout')}
                        style={{ padding: '12px 0', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 15, fontWeight: 700 }}>
                        Check Out
                      </button>
                    )}
                    {ci?.checkout_time && (
                      <div style={{ textAlign: 'center', fontSize: 13, color: '#aaa', padding: '10px 0' }}>Gone home ✓</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 24 }}
          onClick={closeModal}>
          <div style={{ background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}
            onClick={e => e.stopPropagation()}>

            <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>
              {modal.mode === 'checkin' ? '✓ Check In' : 'Check Out'} — {modal.child.name}
            </h2>
            <p style={{ fontSize: 14, color: '#888', marginBottom: 24 }}>
              {modal.mode === 'checkin' ? 'Who is dropping off?' : 'Who is picking up?'}
            </p>

            {/* Person options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
              {getDropoffOptions(modal.child).map(opt => (
                <button key={opt.type + opt.name} onClick={() => setSelectedPerson({ name: opt.name, type: opt.type })}
                  style={{ padding: '16px 20px', borderRadius: 12, border: '2px solid', cursor: 'pointer', fontSize: 15, textAlign: 'left', fontWeight: 500,
                    borderColor: selectedPerson?.name === opt.name ? '#111' : '#e5e7eb',
                    background: selectedPerson?.name === opt.name ? '#111' : '#fafafa',
                    color: selectedPerson?.name === opt.name ? '#fff' : '#111' }}>
                  {opt.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button onClick={closeModal}
                style={{ flex: 1, padding: '14px 0', border: '1px solid #ddd', borderRadius: 10, cursor: 'pointer', fontSize: 15, background: '#fff' }}>
                Cancel
              </button>
              <button onClick={confirm} disabled={!selectedPerson || confirming}
                style={{ flex: 2, padding: '14px 0', background: selectedPerson ? (modal.mode === 'checkin' ? '#16a34a' : '#dc2626') : '#ccc',
                  color: '#fff', border: 'none', borderRadius: 10, cursor: selectedPerson ? 'pointer' : 'not-allowed',
                  fontSize: 16, fontWeight: 700 }}>
                {confirming ? 'Saving...' : `Confirm ${modal.mode === 'checkin' ? 'Check-In' : 'Check-Out'}`}
              </button>
            </div>

            <p style={{ textAlign: 'center', fontSize: 12, color: '#aaa', marginTop: 14 }}>
              Time will be recorded as {new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
