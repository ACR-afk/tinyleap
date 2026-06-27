import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiFetch } from '../../lib/api'
import { getUser } from '../../lib/auth'
import { T } from '../../lib/theme'

interface Child {
  id: number; name: string; nickname: string; dob: string; gender: string
  allergies: string; medical_conditions: string; medications: string
  pediatrician_name: string; pediatrician_phone: string
  emergencyContacts: { name: string; relationship: string; phone: string }[]
  authorizedPickups: { name: string; relationship: string; phone: string }[]
  parents: { id: number; name: string; email: string }[]
}

interface Note {
  id: number; date: string; mood: string; food: string; nap_minutes: number; notes: string
}

interface Photo {
  id: number; filename: string
}

interface Message {
  id: number; sender_id: number; sender_name: string; body: string; created_at: string
}

interface MilestoneItem {
  title: string; category: string; age_min: number; age_max: number
  age_label: string; marked: boolean; marked_at: string | null
}

const MOODS = ['😊 Happy', '😐 Okay', '😢 Sad', '😴 Tired', '🤒 Unwell']
const FOOD = ['Ate well', 'Ate some', 'Didn\'t eat', 'Ate extra']

function getAge(dob: string) {
  const b = new Date(dob), n = new Date()
  const m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth()
  return `${Math.floor(m / 12)}y ${m % 12}m`
}

function todayStr() { return new Date().toISOString().split('T')[0] }

const S = {
  card: { background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 12, padding: 16, marginBottom: 14 },
  label: { fontSize: 12, color: '#555', display: 'block', marginBottom: 4 },
  input: { padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, width: '100%', background: '#fff', color: '#111' },
  btn: { padding: '8px 16px', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 6, cursor: 'pointer', fontSize: 13, background: 'rgba(255,255,255,0.15)', color: '#f1f5f9' },
  btnPrimary: { padding: '8px 20px', background: 'linear-gradient(135deg,#7c3aed,#0d9488)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 as const },
  chip: (active: boolean) => ({
    padding: '6px 12px', borderRadius: 99, cursor: 'pointer', fontSize: 13,
    background: active ? 'linear-gradient(135deg,#7c3aed,#0d9488)' : 'rgba(255,255,255,0.1)',
    color: active ? '#fff' : '#94a3b8',
    border: 'none'
  }),
  alert: { background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.3)', borderRadius: 6, padding: '8px 12px', fontSize: 13, color: '#fbbf24', marginBottom: 8 },
  tag: { fontSize: 11, padding: '2px 8px', borderRadius: 99, background: '#f0f0f0', color: '#555', display: 'inline-block', marginRight: 4 },
}

export default function ChildDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const me = getUser()
  const [child, setChild] = useState<Child | null>(null)
  const [selectedDate, setSelectedDate] = useState(todayStr())
  const [attendance, setAttendance] = useState<'present' | 'absent' | null>(null)
  const [mood, setMood] = useState('')
  const [food, setFood] = useState('')
  const [nap, setNap] = useState('')
  const [noteText, setNoteText] = useState('')
  const [pastNotes, setPastNotes] = useState<Note[]>([])
  const [saved, setSaved] = useState(false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [msgText, setMsgText] = useState('')
  const [activeTab, setActiveTab] = useState<'notes' | 'milestones' | 'photos' | 'chat'>('notes')
  const [milestoneData, setMilestoneData] = useState<{ age_months: number; milestones: MilestoneItem[] } | null>(null)

  useEffect(() => {
    apiFetch(`/children/${id}`).then(setChild)
    apiFetch(`/notes/${id}`).then(setPastNotes)
    apiFetch(`/photos/${id}`).then(setPhotos)
    apiFetch(`/milestones/${id}`).then(setMilestoneData)
    apiFetch(`/messages/${id}`).then(setMessages)
  }, [id])

  // Reload messages whenever teacher opens the chat tab
  useEffect(() => {
    if (activeTab !== 'chat') return
    apiFetch(`/messages/${id}`).then(setMessages).catch(() => {})
  }, [activeTab, id])

  useEffect(() => {
    // Load attendance + note for selected date
    Promise.all([
      apiFetch(`/attendance/${selectedDate}`),
      apiFetch(`/notes/${id}?date=${selectedDate}`),
    ]).then(([att, notes]) => {
      const record = att.find((r: any) => r.child_id === Number(id))
      setAttendance(record?.status || null)
      const note = notes[0]
      setMood(note?.mood || '')
      setFood(note?.food || '')
      setNap(note?.nap_minutes?.toString() || '')
      setNoteText(note?.notes || '')
    })
    setSaved(false)
  }, [selectedDate, id])

  async function markAttendance(status: 'present' | 'absent') {
    await apiFetch('/attendance', { method: 'POST', body: JSON.stringify({ child_id: Number(id), date: selectedDate, status }) })
    setAttendance(status)
  }

  async function saveNote(e: React.FormEvent) {
    e.preventDefault()
    await apiFetch(`/notes/${id}`, {
      method: 'POST',
      body: JSON.stringify({ date: selectedDate, mood, food, nap_minutes: nap ? Number(nap) : null, notes: noteText }),
    })
    setSaved(true)
    const updated = await apiFetch(`/notes/${id}`)
    setPastNotes(updated)
  }

  async function uploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const form = new FormData()
    form.append('photo', file)
    const token = localStorage.getItem('token')
    const res = await fetch(`/api/photos/${id}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form })
    const photo = await res.json()
    setPhotos(prev => [photo, ...prev])
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!msgText.trim() || !child?.parents[0]) return
    const msg = await apiFetch(`/messages/${id}`, {
      method: 'POST',
      body: JSON.stringify({ recipient_id: child.parents[0].id, body: msgText }),
    })
    setMessages(prev => [...prev, msg])
    setMsgText('')
  }

  async function toggleMilestone(m: MilestoneItem) {
    const action = m.marked ? 'unmark' : 'mark'
    await apiFetch(`/milestones/${id}/${action}`, {
      method: 'POST',
      body: JSON.stringify({ title: m.title, category: m.category, age_min: m.age_min, age_max: m.age_max }),
    })
    const updated = await apiFetch(`/milestones/${id}`)
    setMilestoneData(updated)
  }

  if (!child) return <p style={{ padding: 24, color: '#666' }}>Loading...</p>

  return (
    <div style={{ minHeight: '100vh' }}>
      <div style={T.nav}>
        <button onClick={() => navigate('/teacher')} style={T.btnGhost}>← Classroom</button>
        <span style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>{child.name}</span>
        <span style={{ fontSize: 13, color: '#64748b' }}>{child.classroom}</span>
      </div>
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '0 24px 40px' }}>

      {/* Child header */}
      <div style={{ ...S.card, display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, color: '#5b21b6', flexShrink: 0 }}>
          {child.name[0]}
        </div>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 20, marginBottom: 2 }}>{child.name} {child.nickname ? `(${child.nickname})` : ''}</h1>
          <p style={{ fontSize: 13, color: '#666', marginBottom: 10 }}>Age {getAge(child.dob)} · DOB {child.dob}</p>
          {child.allergies && <div style={S.alert}>⚠ Allergies: {child.allergies}</div>}
          {child.medical_conditions && <div style={S.alert}>⚕ Medical: {child.medical_conditions}</div>}
          {child.medications && <div style={S.alert}>💊 Medications: {child.medications}</div>}
        </div>
        <div style={{ fontSize: 12, color: '#888', textAlign: 'right' }}>
          {child.parents.map(p => <p key={p.id}>👤 {p.name}</p>)}
          {child.pediatrician_name && <p style={{ marginTop: 4 }}>🩺 {child.pediatrician_name}</p>}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16, flexWrap: 'wrap' }}>
        {([
          { key: 'notes', label: '📝 Notes' },
          { key: 'milestones', label: '🌱 Milestones' },
          { key: 'photos', label: '📷 Photos' },
          { key: 'chat', label: '💬 Chat' },
        ] as const).map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            style={{ padding: '8px 20px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: activeTab === tab.key ? 600 : 400,
              background: activeTab === tab.key ? '#111' : '#f0f0f0', color: activeTab === tab.key ? '#fff' : '#555' }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Notes tab — two-column layout */}
      {activeTab === 'notes' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {/* Left — Date + attendance + note form */}
          <div>
            <div style={S.card}>
              <label style={S.label}>Date</label>
              <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
                max={todayStr()} style={{ ...S.input, marginBottom: 14 }} />

              <label style={{ ...S.label, marginBottom: 8 }}>Attendance</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button style={S.chip(attendance === 'present')} onClick={() => markAttendance('present')}>✓ Present</button>
                <button style={S.chip(attendance === 'absent')} onClick={() => markAttendance('absent')}>✗ Absent</button>
              </div>
            </div>

            <div style={S.card}>
              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>Daily note — {selectedDate}</h3>
              <form onSubmit={saveNote}>
                <label style={S.label}>Mood</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                  {MOODS.map(m => (
                    <button key={m} type="button" style={S.chip(mood === m)} onClick={() => setMood(mood === m ? '' : m)}>{m}</button>
                  ))}
                </div>

                <label style={S.label}>Food</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                  {FOOD.map(f => (
                    <button key={f} type="button" style={S.chip(food === f)} onClick={() => setFood(food === f ? '' : f)}>{f}</button>
                  ))}
                </div>

                <label style={S.label}>Nap (minutes)</label>
                <input type="number" value={nap} onChange={e => setNap(e.target.value)} placeholder="e.g. 90"
                  style={{ ...S.input, marginBottom: 12 }} min={0} max={480} />

                <label style={S.label}>Notes for parents</label>
                <textarea value={noteText} onChange={e => setNoteText(e.target.value)}
                  placeholder="What did the child do today? Any observations..."
                  style={{ ...S.input, minHeight: 90, resize: 'vertical', marginBottom: 12 }} />

                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button type="submit" style={S.btnPrimary}>Save note</button>
                  {saved && <span style={{ fontSize: 13, color: '#16a34a' }}>✓ Saved</span>}
                </div>
              </form>
            </div>
          </div>

          {/* Right — Past notes + emergency contacts */}
          <div>
            <div style={S.card}>
              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Recent notes</h3>
              {pastNotes.length === 0 ? (
                <p style={{ fontSize: 13, color: '#888' }}>No notes yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {pastNotes.map(n => (
                    <div key={n.id} style={{ paddingBottom: 10, borderBottom: '1px solid #eee' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{n.date}</span>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {n.mood && <span style={S.tag}>{n.mood}</span>}
                          {n.food && <span style={S.tag}>{n.food}</span>}
                          {n.nap_minutes && <span style={S.tag}>{n.nap_minutes}m nap</span>}
                        </div>
                      </div>
                      {n.notes && <p style={{ fontSize: 13, color: '#444' }}>{n.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={S.card}>
              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>Emergency contacts</h3>
              {child.emergencyContacts.map((ec, i) => (
                <div key={i} style={{ marginBottom: 8, paddingBottom: 8, borderBottom: i < child.emergencyContacts.length - 1 ? '1px solid #eee' : 'none' }}>
                  <p style={{ fontSize: 13, fontWeight: 500 }}>{ec.name} <span style={{ color: '#888', fontWeight: 400 }}>· {ec.relationship}</span></p>
                  <p style={{ fontSize: 12, color: '#666' }}>{ec.phone}</p>
                </div>
              ))}
              {child.emergencyContacts.length === 0 && <p style={{ fontSize: 13, color: '#888' }}>None on file.</p>}

              <h3 style={{ fontSize: 14, fontWeight: 600, margin: '14px 0 10px' }}>Authorized pickups</h3>
              {child.authorizedPickups.map((p, i) => (
                <div key={i} style={{ marginBottom: 8 }}>
                  <p style={{ fontSize: 13, fontWeight: 500 }}>{p.name} <span style={{ color: '#888', fontWeight: 400 }}>· {p.relationship}</span></p>
                  <p style={{ fontSize: 12, color: '#666' }}>{p.phone}</p>
                </div>
              ))}
              {child.authorizedPickups.length === 0 && <p style={{ fontSize: 13, color: '#888' }}>None on file.</p>}
            </div>
          </div>
        </div>
      )}

      {/* Milestones tab — full width */}
      {activeTab === 'milestones' && (
        <div>
          {!milestoneData ? (
            <p style={{ color: '#888', fontSize: 13 }}>Loading milestones...</p>
          ) : (() => {
            const { age_months, milestones } = milestoneData
            const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
              'Gross Motor': { bg: '#dbeafe', text: '#1e40af' },
              'Fine Motor':  { bg: '#dcfce7', text: '#15803d' },
              'Language':    { bg: '#fef9c3', text: '#854d0e' },
              'Communication': { bg: '#fef9c3', text: '#854d0e' },
              'Social':      { bg: '#fce7f3', text: '#9d174d' },
              'Cognitive':   { bg: '#ede9fe', text: '#5b21b6' },
            }

            // Group by age range
            const groups: Record<string, MilestoneItem[]> = {}
            milestones.forEach(m => {
              if (!groups[m.age_label]) groups[m.age_label] = []
              groups[m.age_label].push(m)
            })

            const markedCount = milestones.filter(m => m.marked).length

            return (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                  <p style={{ fontSize: 13, color: '#666' }}>
                    Age: <strong>{Math.floor(age_months / 12)}y {age_months % 12}m</strong> · {markedCount} of {milestones.length} milestones reached
                  </p>
                  <div style={{ flex: 1, height: 6, background: '#f0f0f0', borderRadius: 99 }}>
                    <div style={{ height: '100%', borderRadius: 99, background: '#16a34a', width: `${milestones.length ? (markedCount / milestones.length) * 100 : 0}%`, transition: 'width 0.3s' }} />
                  </div>
                </div>

                {Object.entries(groups).map(([ageLabel, items]) => (
                  <div key={ageLabel} style={{ ...S.card, marginBottom: 12 }}>
                    <h3 style={{ fontSize: 13, fontWeight: 600, color: '#888', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>{ageLabel}</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {items.map(m => {
                        const colors = CATEGORY_COLORS[m.category] || { bg: '#f0f0f0', text: '#333' }
                        return (
                          <div key={m.title} onClick={() => toggleMilestone(m)}
                            style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
                              background: m.marked ? '#f0fdf4' : '#fafafa', border: `1px solid ${m.marked ? '#bbf7d0' : '#eee'}` }}>
                            <div style={{ width: 20, height: 20, borderRadius: 4, border: `2px solid ${m.marked ? '#16a34a' : '#ccc'}`,
                              background: m.marked ? '#16a34a' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: 12, color: '#fff', flexShrink: 0 }}>
                              {m.marked ? '✓' : ''}
                            </div>
                            <span style={{ fontSize: 13, flex: 1, color: m.marked ? '#15803d' : '#333', textDecoration: m.marked ? 'none' : 'none' }}>
                              {m.title}
                            </span>
                            <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, background: colors.bg, color: colors.text, flexShrink: 0 }}>
                              {m.category}
                            </span>
                            {m.marked_at && (
                              <span style={{ fontSize: 11, color: '#888', flexShrink: 0 }}>
                                {new Date(m.marked_at).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </>
            )
          })()}
        </div>
      )}

      {/* Photos tab — full width */}
      {activeTab === 'photos' && (
        <div style={S.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600 }}>Photo gallery</h3>
            <div>
              <input ref={fileRef} type="file" accept="image/*" onChange={uploadPhoto} style={{ display: 'none' }} />
              <button onClick={() => fileRef.current?.click()} style={S.btnPrimary} disabled={uploading}>
                {uploading ? 'Uploading...' : '+ Upload photo'}
              </button>
            </div>
          </div>
          {photos.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#888', fontSize: 13 }}>
              <p style={{ fontSize: 32, marginBottom: 8 }}>📷</p>
              <p>No photos yet. Upload the first one!</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
              {photos.map(photo => (
                <a key={photo.id} href={`/uploads/${photo.filename}`} target="_blank" rel="noreferrer"
                  style={{ display: 'block', aspectRatio: '1', borderRadius: 8, overflow: 'hidden', border: '1px solid #eee' }}>
                  <img src={`/uploads/${photo.filename}`} alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Chat tab — full width */}
      {activeTab === 'chat' && (
        <div style={S.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600 }}>
              Chat with {child.parents[0]?.name || 'parent'}
            </h3>
            {child.parents[0] && (
              <span style={{ fontSize: 12, color: '#888' }}>{child.parents[0].email}</span>
            )}
          </div>

          {!child.parents[0] ? (
            <p style={{ fontSize: 13, color: '#888' }}>No parent linked to this child yet.</p>
          ) : (
            <>
              {/* Message thread */}
              <div style={{ minHeight: 200, maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16, padding: '4px 0' }}>
                {messages.length === 0 && (
                  <p style={{ fontSize: 13, color: '#888', textAlign: 'center', marginTop: 60 }}>No messages yet. Start the conversation.</p>
                )}
                {messages.map(msg => {
                  const isMine = msg.sender_id === me?.id
                  return (
                    <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start' }}>
                      <div style={{
                        maxWidth: '70%', padding: '8px 12px', borderRadius: 10,
                        background: isMine ? '#111' : '#f0f0f0',
                        color: isMine ? '#fff' : '#111',
                        fontSize: 13
                      }}>
                        {msg.body}
                      </div>
                      <span style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>
                        {isMine ? 'You' : msg.sender_name} · {new Date(msg.created_at).toLocaleString()}
                      </span>
                    </div>
                  )
                })}
              </div>

              {/* Compose */}
              <form onSubmit={sendMessage} style={{ display: 'flex', gap: 8 }}>
                <input value={msgText} onChange={e => setMsgText(e.target.value)}
                  placeholder="Type a message..."
                  style={{ ...S.input, flex: 1 }} />
                <button type="submit" style={S.btnPrimary} disabled={!msgText.trim()}>Send</button>
              </form>
            </>
          )}
        </div>
      )}
      </div>
    </div>
  )
}
