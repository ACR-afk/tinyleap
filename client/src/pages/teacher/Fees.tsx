import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../../lib/api'
import { T, statusBadge } from '../../lib/theme'

interface Summary {
  child_id: number; child_name: string; total_paid: number; total_outstanding: number
  total_late: number; open_count: number; next_due: string | null
}
interface Payment {
  id: number; child_id: number; child_name: string; amount: number; due_date: string
  paid_date: string | null; payment_method: string | null; status: 'pending' | 'paid' | 'late' | 'waived'
  notes: string | null; logged_by_name: string
}

const METHODS = ['cash', 'check', 'zelle', 'stripe', 'venmo', 'other']
function todayStr() { return new Date().toISOString().split('T')[0] }

export default function Fees() {
  const navigate = useNavigate()
  const [summary, setSummary] = useState<Summary[]>([])
  const [selected, setSelected] = useState<Summary | null>(null)
  const [history, setHistory] = useState<Payment[]>([])
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ amount: '', due_date: todayStr(), paid_date: '', payment_method: 'cash', status: 'pending', notes: '' })
  const [saving, setSaving] = useState(false)
  const [markingId, setMarkingId] = useState<number | null>(null)
  const [markMethod, setMarkMethod] = useState('cash')

  useEffect(() => {
    apiFetch('/payments/summary').then(data => { setSummary(data); setLoading(false) })
  }, [])

  async function selectChild(s: Summary) {
    setSelected(s); setShowForm(false)
    setHistory(await apiFetch(`/payments?child_id=${s.child_id}`))
  }

  async function addPayment(e: React.FormEvent) {
    e.preventDefault()
    if (!selected || !form.amount || !form.due_date) return
    setSaving(true)
    await apiFetch('/payments', { method: 'POST', body: JSON.stringify({
      child_id: selected.child_id, amount: parseFloat(form.amount), due_date: form.due_date,
      paid_date: form.status === 'paid' ? (form.paid_date || todayStr()) : null,
      payment_method: form.status === 'paid' ? form.payment_method : null,
      status: form.status, notes: form.notes || null,
    })})
    const [hist, sum] = await Promise.all([apiFetch(`/payments?child_id=${selected.child_id}`), apiFetch('/payments/summary')])
    setHistory(hist); setSummary(sum)
    setSelected(sum.find((s: Summary) => s.child_id === selected.child_id) || null)
    setForm({ amount: '', due_date: todayStr(), paid_date: '', payment_method: 'cash', status: 'pending', notes: '' })
    setShowForm(false); setSaving(false)
  }

  async function markPaid(payment: Payment) {
    await apiFetch(`/payments/${payment.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'paid', paid_date: todayStr(), payment_method: markMethod, notes: payment.notes }) })
    const [hist, sum] = await Promise.all([apiFetch(`/payments?child_id=${payment.child_id}`), apiFetch('/payments/summary')])
    setHistory(hist); setSummary(sum)
    setSelected(sum.find((s: Summary) => s.child_id === payment.child_id) || null)
    setMarkingId(null)
  }

  async function deletePayment(id: number, child_id: number) {
    if (!confirm('Delete this payment record?')) return
    await apiFetch(`/payments/${id}`, { method: 'DELETE' })
    const [hist, sum] = await Promise.all([apiFetch(`/payments?child_id=${child_id}`), apiFetch('/payments/summary')])
    setHistory(hist); setSummary(sum)
    setSelected(sum.find((s: Summary) => s.child_id === child_id) || null)
  }

  const totalCollected = summary.reduce((a, s) => a + s.total_paid, 0)
  const totalOutstanding = summary.reduce((a, s) => a + s.total_outstanding, 0)
  const overdueCount = summary.filter(s => s.total_late > 0).length

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Nav */}
      <div style={T.nav}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/teacher')} style={T.btnGhost}>← Dashboard</button>
          <span style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>💰 Fee Tracker</span>
        </div>
        <span style={{ fontSize: 13, color: '#64748b' }}>{todayStr()}</span>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 40px' }}>
        {/* Summary stats */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 28 }}>
          {[
            { label: 'Total collected', value: `$${totalCollected.toFixed(2)}`, color: '#4ade80', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.25)' },
            { label: 'Outstanding', value: `$${totalOutstanding.toFixed(2)}`, color: '#fbbf24', bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.25)' },
            { label: 'Families with late fees', value: overdueCount, color: '#fca5a5', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.25)' },
          ].map(s => (
            <div key={s.label} style={{ flex: 1, padding: '18px 20px', background: s.bg, border: `1px solid ${s.border}`, borderRadius: 12, textAlign: 'center', backdropFilter: 'blur(10px)' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 12, color: s.color, marginTop: 3, opacity: 0.8 }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20 }}>
          {/* Left — family list */}
          <div>
            <h3 style={{ fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>Families</h3>
            {loading ? <p style={{ color: '#64748b', fontSize: 13 }}>Loading...</p> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {summary.map(s => (
                  <div key={s.child_id} onClick={() => selectChild(s)}
                    style={{ ...T.cardFlush, cursor: 'pointer', marginBottom: 0,
                      border: selected?.child_id === s.child_id ? '1px solid rgba(167,139,250,0.5)' : '1px solid rgba(255,255,255,0.1)',
                      boxShadow: selected?.child_id === s.child_id ? '0 0 0 2px rgba(167,139,250,0.2)' : 'none' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, fontSize: 14, color: '#f1f5f9' }}>{s.child_name}</span>
                      {s.total_late > 0 && <span style={statusBadge('late')}>Late</span>}
                    </div>
                    <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                      <span style={{ fontSize: 12, color: '#4ade80' }}>✓ ${s.total_paid.toFixed(2)}</span>
                      {s.total_outstanding > 0 && <span style={{ fontSize: 12, color: '#fbbf24' }}>⏳ ${s.total_outstanding.toFixed(2)}</span>}
                    </div>
                    {s.open_count > 0 && <p style={{ fontSize: 11, color: '#64748b', marginTop: 3 }}>{s.open_count} open invoice{s.open_count > 1 ? 's' : ''}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right — detail panel */}
          <div>
            {!selected ? (
              <div style={{ ...T.card, textAlign: 'center', padding: 60 }}>
                <p style={{ fontSize: 36, marginBottom: 10 }}>💰</p>
                <p style={{ color: '#64748b', fontSize: 14 }}>Select a family to view payment history</p>
              </div>
            ) : (
              <>
                {/* Child header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div>
                    <h2 style={{ fontSize: 20, fontWeight: 700, color: '#f1f5f9' }}>{selected.child_name}</h2>
                    <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 2 }}>
                      ${selected.total_paid.toFixed(2)} collected · ${selected.total_outstanding.toFixed(2)} outstanding
                    </p>
                  </div>
                  <button onClick={() => setShowForm(!showForm)} style={showForm ? T.btnGhost : T.btnPrimary}>
                    {showForm ? 'Cancel' : '+ Add record'}
                  </button>
                </div>

                {/* Add form */}
                {showForm && (
                  <form onSubmit={addPayment} style={{ ...T.card, marginBottom: 16 }}>
                    <h3 style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 14 }}>New payment record</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                      <div>
                        <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Amount ($) *</label>
                        <input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))}
                          placeholder="800.00" step="0.01" min="0" style={T.input} />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Due date *</label>
                        <input type="date" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} style={T.input} />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Status</label>
                        <select value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))} style={T.select}>
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="late">Late</option>
                          <option value="waived">Waived</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Payment method</label>
                        <select value={form.payment_method} onChange={e => setForm(p => ({ ...p, payment_method: e.target.value }))} style={T.select}>
                          {METHODS.map(m => <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                        </select>
                      </div>
                      {form.status === 'paid' && (
                        <div>
                          <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Date paid</label>
                          <input type="date" value={form.paid_date || todayStr()} onChange={e => setForm(p => ({ ...p, paid_date: e.target.value }))} style={T.input} />
                        </div>
                      )}
                    </div>
                    <div style={{ marginBottom: 14 }}>
                      <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Notes</label>
                      <input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                        placeholder="e.g. July tuition" style={T.input} />
                    </div>
                    <button type="submit" disabled={!form.amount || saving} style={T.btnPrimary}>
                      {saving ? 'Saving...' : 'Save record'}
                    </button>
                  </form>
                )}

                {/* Payment history */}
                {history.length === 0 ? (
                  <div style={{ ...T.card, textAlign: 'center', padding: 40 }}>
                    <p style={{ color: '#64748b', fontSize: 13 }}>No payment records yet. Click "+ Add record" to log the first payment.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {history.map(p => {
                      const isMarking = markingId === p.id
                      return (
                        <div key={p.id} style={{ ...T.cardFlush, marginBottom: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <span style={{ fontSize: 20, fontWeight: 700, color: '#f1f5f9' }}>${p.amount.toFixed(2)}</span>
                              <span style={statusBadge(p.status)}>{p.status.charAt(0).toUpperCase() + p.status.slice(1)}</span>
                            </div>
                            <button onClick={() => deletePayment(p.id, p.child_id)}
                              style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 16 }}>✕</button>
                          </div>
                          <div style={{ display: 'flex', gap: 14, fontSize: 12, color: '#94a3b8', flexWrap: 'wrap' }}>
                            <span>📅 Due: {p.due_date}</span>
                            {p.paid_date && <span>✓ Paid: {p.paid_date}</span>}
                            {p.payment_method && <span>via {p.payment_method}</span>}
                            {p.notes && <span style={{ fontStyle: 'italic' }}>"{p.notes}"</span>}
                          </div>
                          {p.status !== 'paid' && p.status !== 'waived' && (
                            <div style={{ marginTop: 10 }}>
                              {!isMarking ? (
                                <button onClick={() => { setMarkingId(p.id); setMarkMethod('cash') }} style={T.btnSuccess}>
                                  ✓ Mark as paid
                                </button>
                              ) : (
                                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                  <span style={{ fontSize: 12, color: '#94a3b8' }}>Method:</span>
                                  <select value={markMethod} onChange={e => setMarkMethod(e.target.value)} style={{ ...T.select, width: 'auto', padding: '6px 10px' }}>
                                    {METHODS.map(m => <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                                  </select>
                                  <button onClick={() => markPaid(p)} style={T.btnSuccess}>Confirm</button>
                                  <button onClick={() => setMarkingId(null)} style={T.btnGhost}>Cancel</button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
