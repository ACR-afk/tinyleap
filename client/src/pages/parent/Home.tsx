import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../../lib/api'
import { clearAuth, getUser } from '../../lib/auth'
import { T } from '../../lib/theme'

interface Child {
  id: number; name: string; nickname: string; dob: string
  allergies: string; medical_conditions: string; classroom: string
  parents: { id: number; name: string }[]
}

interface DailyNote {
  date: string; mood: string; food: string; nap_minutes: number; notes: string
}

interface Milestone {
  title: string; category: string; age_label: string; marked: boolean; marked_at: string | null
}

interface Message {
  id: number; sender_id: number; sender_name: string; body: string; created_at: string
}

interface Photo {
  id: number; filename: string
}

function todayStr() { return new Date().toISOString().split('T')[0] }

function getAge(dob: string) {
  const b = new Date(dob), n = new Date()
  const m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth()
  return `${Math.floor(m / 12)}y ${m % 12}m`
}

const S = {
  card: { background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 12, padding: 16, marginBottom: 14 },
  tag: { fontSize: 11, padding: '2px 8px', borderRadius: 99, background: '#e0e7ff', color: '#3730a3', display: 'inline-block', marginRight: 4 },
  input: { padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, width: '100%', background: '#fff', color: '#111' },
  btnPrimary: { padding: '8px 20px', background: 'linear-gradient(135deg,#7c3aed,#0d9488)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 as const },
}

export default function ParentHome() {
  const navigate = useNavigate()
  const me = getUser()
  const today = todayStr()

  const [children, setChildren] = useState<Child[]>([])
  const [activeChild, setActiveChild] = useState<Child | null>(null)
  const [activeTab, setActiveTab] = useState<'today' | 'milestones' | 'photos' | 'chat' | 'calendar'>('today')
  const [selectedDate, setSelectedDate] = useState(todayStr())
  const [calEvents, setCalEvents] = useState<{ id: number; title: string; date: string; type: string }[]>([])
  const [todayMeals, setTodayMeals] = useState<{ meal_type: string; description: string; allergens: string }[]>([])
  const [todayActivities, setTodayActivities] = useState<{ id: number; title: string; start_time: string; end_time: string; category: string; description: string }[]>([])
  const [todayNote, setTodayNote] = useState<DailyNote | null>(null)
  const [todayAttendance, setTodayAttendance] = useState<string | null>(null)
  const [milestoneData, setMilestoneData] = useState<{ age_months: number; milestones: Milestone[] } | null>(null)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [msgText, setMsgText] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [teacher, setTeacher] = useState<{ id: number; name: string } | null>(null)
  const [showFoodForm, setShowFoodForm] = useState(false)
  const [foodDesc, setFoodDesc] = useState('')
  const [foodAllergens, setFoodAllergens] = useState('')
  const [foodSent, setFoodSent] = useState(false)

  useEffect(() => {
    apiFetch('/children').then((kids: Child[]) => {
      setChildren(kids)
      if (kids.length > 0) setActiveChild(kids[0])
    })
    apiFetch('/calendar').then(setCalEvents)
    apiFetch('/users/teacher').then(setTeacher).catch(() => {})
  }, [])

  useEffect(() => {
    if (!activeChild) return
    const cid = activeChild.id
    apiFetch(`/milestones/${cid}`).then(setMilestoneData).catch(() => {})
    apiFetch(`/photos/${cid}`).then(setPhotos).catch(() => {})
    apiFetch(`/messages/${cid}`).then(setMessages).catch(() => {})
  }, [activeChild])

  // Reload daily data whenever child or selected date changes
  useEffect(() => {
    if (!activeChild) return
    const cid = activeChild.id
    apiFetch(`/notes/${cid}?date=${selectedDate}`).then(notes => setTodayNote(notes[0] || null)).catch(() => {})
    apiFetch(`/attendance/${selectedDate}`).then(att => {
      const record = att.find((r: any) => r.child_id === cid)
      setTodayAttendance(record?.status || null)
    }).catch(() => {})
    // Meals: find the Monday of the selected date's week
    const d = new Date(selectedDate + 'T12:00:00')
    const dow = d.getDay()
    const mon = new Date(d); mon.setDate(d.getDate() - (dow === 0 ? 6 : dow - 1))
    const weekOf = mon.toISOString().split('T')[0]
    apiFetch(`/meals?week=${weekOf}`).then((meals: any[]) => {
      setTodayMeals(meals.filter((m: any) => m.day_of_week === dow))
    }).catch(() => {})
    apiFetch(`/activities?date=${selectedDate}`).then(setTodayActivities).catch(() => {})
    setFoodSent(false)
    setShowFoodForm(false)
    setFoodDesc('')
    setFoodAllergens('')
  }, [activeChild, selectedDate])

  // Reload messages whenever the user opens the chat tab
  useEffect(() => {
    if (activeTab !== 'chat' || !activeChild) return
    apiFetch(`/messages/${activeChild.id}`).then(setMessages).catch(() => {})
  }, [activeTab, activeChild])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!msgText.trim() || !activeChild) return
    const recipientId = teacher?.id ?? messages.find(m => m.sender_id !== me?.id)?.sender_id
    if (!recipientId) return
    const msg = await apiFetch(`/messages/${activeChild.id}`, {
      method: 'POST',
      body: JSON.stringify({ recipient_id: recipientId, body: msgText }),
    })
    setMessages(prev => [...prev, msg])
    setMsgText('')
  }

  async function uploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !activeChild) return
    setUploading(true)
    const form = new FormData()
    form.append('photo', file)
    const token = localStorage.getItem('token')
    const res = await fetch(`/api/photos/${activeChild.id}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form })
    const photo = await res.json()
    setPhotos(prev => [photo, ...prev])
    setUploading(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  function logout() { clearAuth(); navigate('/login') }

  if (children.length === 0) {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto', padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingBottom: 16, borderBottom: '1px solid #ddd' }}>
          <h1 style={{ fontSize: 20 }}>TinyLeap</h1>
          <button onClick={logout} style={{ padding: '6px 14px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: '#fff', fontSize: 13 }}>Sign out</button>
        </div>
        <div style={{ textAlign: 'center', padding: 48, color: '#888' }}>
          <p style={{ fontSize: 32, marginBottom: 12 }}>⏳</p>
          <p style={{ fontWeight: 600, marginBottom: 8 }}>Waiting for approval</p>
          <p style={{ fontSize: 13 }}>Your child's profile has been submitted. The teacher will approve it shortly.</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <div style={T.nav}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 20 }}>🌱</span>
          <span style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>TinyLeap</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, color: '#94a3b8' }}>{me?.name}</span>
          <button onClick={logout} style={T.btnGhost}>Sign out</button>
        </div>
      </div>
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 24px 40px' }}>

      {/* Child switcher (for siblings) */}
      {children.length > 1 && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {children.map(c => (
            <button key={c.id} onClick={() => setActiveChild(c)}
              style={{ padding: '6px 16px', borderRadius: 99, border: 'none', cursor: 'pointer', fontSize: 13,
                background: activeChild?.id === c.id ? '#111' : '#f0f0f0',
                color: activeChild?.id === c.id ? '#fff' : '#333' }}>
              {c.name}
            </button>
          ))}
        </div>
      )}

      {activeChild && (
        <>
          {/* Child header card */}
          <div style={{ ...S.card, display: 'flex', gap: 16, alignItems: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, color: '#5b21b6', flexShrink: 0 }}>
              {activeChild.name[0]}
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: 18, marginBottom: 2 }}>{activeChild.name} {activeChild.nickname ? `(${activeChild.nickname})` : ''}</h2>
              <p style={{ fontSize: 13, color: '#666' }}>Age {getAge(activeChild.dob)} · {activeChild.classroom}</p>
              {activeChild.allergies && <p style={{ fontSize: 12, color: '#b45309', marginTop: 4 }}>⚠ {activeChild.allergies}</p>}
            </div>
            <div style={{ textAlign: 'right' }}>
              {todayAttendance ? (
                <span style={{ fontSize: 13, fontWeight: 600, color: todayAttendance === 'present' ? '#16a34a' : '#dc2626' }}>
                  {todayAttendance === 'present' ? '✓ Present today' : '✗ Absent today'}
                </span>
              ) : (
                <span style={{ fontSize: 13, color: '#888' }}>Not marked yet</span>
              )}
              <p style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{today}</p>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 16, flexWrap: 'wrap' }}>
            {([
              { key: 'today', label: "📋 Today's note" },
              { key: 'milestones', label: '🌱 Milestones' },
              { key: 'photos', label: '📷 Photos' },
              { key: 'chat', label: '💬 Chat' },
              { key: 'calendar', label: '📅 Calendar' },
            ] as const).map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                style={{ padding: '8px 18px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 13,
                  fontWeight: activeTab === tab.key ? 600 : 400,
                  background: activeTab === tab.key ? '#111' : '#f0f0f0',
                  color: activeTab === tab.key ? '#fff' : '#555' }}>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Today's note tab */}
          {activeTab === 'today' && (
            <div>
              {/* Date navigation */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <button onClick={() => {
                  const d = new Date(selectedDate + 'T12:00:00'); d.setDate(d.getDate() - 1)
                  setSelectedDate(d.toISOString().split('T')[0])
                }} style={{ padding: '6px 14px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: '#fff', fontSize: 14 }}>←</button>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: 14, fontWeight: 600 }}>
                    {selectedDate === today ? '📅 Today' : new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </p>
                  {selectedDate !== today && <p style={{ fontSize: 12, color: '#888' }}>{selectedDate}</p>}
                </div>
                <button onClick={() => {
                  const d = new Date(selectedDate + 'T12:00:00'); d.setDate(d.getDate() + 1)
                  const next = d.toISOString().split('T')[0]
                  if (next <= today) setSelectedDate(next)
                }} style={{ padding: '6px 14px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: '#fff', fontSize: 14, opacity: selectedDate >= today ? 0.3 : 1 }} disabled={selectedDate >= today}>→</button>
              </div>

              {/* Teacher's note */}
              <div style={S.card}>
                <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>📝 {selectedDate === today ? "Today's" : ''} Note</h3>
                {!todayNote ? (
                  <p style={{ fontSize: 13, color: '#888' }}>No note yet for today. Check back later!</p>
                ) : (
                  <div>
                    {(todayNote.mood || todayNote.food || todayNote.nap_minutes) && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                        {todayNote.mood && <span style={{ ...S.tag, background: '#ede9fe', color: '#5b21b6' }}>{todayNote.mood}</span>}
                        {todayNote.food && <span style={{ ...S.tag, background: '#dcfce7', color: '#15803d' }}>{todayNote.food}</span>}
                        {todayNote.nap_minutes && <span style={{ ...S.tag, background: '#dbeafe', color: '#1e40af' }}>💤 {todayNote.nap_minutes}m nap</span>}
                      </div>
                    )}
                    {todayNote.notes && (
                      <p style={{ fontSize: 14, color: '#333', lineHeight: 1.6, background: '#f9f9f9', padding: 12, borderRadius: 6 }}>
                        {todayNote.notes}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Today's meals */}
              <div style={S.card}>
                <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>🍽️ {selectedDate === today ? "Today's" : ''} Meals</h3>
                {todayMeals.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#888' }}>Menu not posted yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {[
                      { key: 'morning_snack', label: 'Morning Snack', emoji: '🍎' },
                      { key: 'lunch',          label: 'Lunch',         emoji: '🍱' },
                      { key: 'afternoon_snack',label: 'Afternoon Snack',emoji: '🥛' },
                    ].map(mt => {
                      const meal = todayMeals.find(m => m.meal_type === mt.key)
                      if (!meal) return null
                      return (
                        <div key={mt.key} style={{ display: 'flex', gap: 12, padding: '10px 12px', background: '#f9f9f9', borderRadius: 8 }}>
                          <span style={{ fontSize: 20 }}>{mt.emoji}</span>
                          <div>
                            <p style={{ fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 2 }}>{mt.label}</p>
                            <p style={{ fontSize: 14, color: '#333' }}>{meal.description}</p>
                            {meal.allergens && <p style={{ fontSize: 12, color: '#b45309', marginTop: 2 }}>⚠ {meal.allergens}</p>}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Today's activities */}
              {todayActivities.length > 0 && (
                <div style={S.card}>
                  <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>🎯 {selectedDate === today ? "Today's" : ''} Activities</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {todayActivities.map(act => (
                      <div key={act.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 12px', background: '#f9f9f9', borderRadius: 8 }}>
                        {act.start_time && <span style={{ fontSize: 12, color: '#888', minWidth: 50, paddingTop: 2 }}>{act.start_time}</span>}
                        <div>
                          <p style={{ fontSize: 14, fontWeight: 600, color: '#333' }}>{act.title}</p>
                          {act.description && <p style={{ fontSize: 13, color: '#666', marginTop: 2 }}>{act.description}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Food alert — only relevant for today */}
              {selectedDate === today && <div style={S.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showFoodForm ? 14 : 0 }}>
                  <div>
                    <h3 style={{ fontSize: 14, fontWeight: 600 }}>🏠 Sending food from home?</h3>
                    {!showFoodForm && <p style={{ fontSize: 12, color: '#888', marginTop: 2 }}>Let the teacher know so they can check for allergies.</p>}
                  </div>
                  {!foodSent && (
                    <button onClick={() => setShowFoodForm(!showFoodForm)}
                      style={{ padding: '6px 14px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: showFoodForm ? '#f0f0f0' : '#111', color: showFoodForm ? '#333' : '#fff', fontSize: 13, flexShrink: 0 }}>
                      {showFoodForm ? 'Cancel' : '+ Alert teacher'}
                    </button>
                  )}
                </div>

                {foodSent && (
                  <p style={{ fontSize: 13, color: '#16a34a', fontWeight: 500 }}>✓ Teacher has been notified.</p>
                )}

                {showFoodForm && !foodSent && activeChild && (
                  <form onSubmit={async e => {
                    e.preventDefault()
                    if (!foodDesc.trim()) return
                    await apiFetch('/food-alerts', {
                      method: 'POST',
                      body: JSON.stringify({ child_id: activeChild.id, date: today, description: foodDesc, allergen_notes: foodAllergens }),
                    })
                    setShowFoodForm(false)
                    setFoodSent(true)
                  }}>
                    <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>What are you sending? *</label>
                    <input value={foodDesc} onChange={e => setFoodDesc(e.target.value)}
                      placeholder="e.g. Lunchbox with rice, dal, and fruit"
                      style={{ width: '100%', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13, marginBottom: 10, boxSizing: 'border-box' }} />
                    <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>Any allergens to flag?</label>
                    <input value={foodAllergens} onChange={e => setFoodAllergens(e.target.value)}
                      placeholder="e.g. Contains sesame"
                      style={{ width: '100%', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13, marginBottom: 14, boxSizing: 'border-box' }} />
                    <button type="submit" disabled={!foodDesc.trim()}
                      style={{ padding: '9px 24px', background: '#111', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                      Send alert
                    </button>
                  </form>
                )}
              </div>}
            </div>
          )}

          {/* Milestones tab — read-only */}
          {activeTab === 'milestones' && (
            <div>
              {!milestoneData ? (
                <p style={{ color: '#888', fontSize: 13 }}>Loading...</p>
              ) : (() => {
                const marked = milestoneData.milestones.filter(m => m.marked)
                const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
                  'Gross Motor': { bg: '#dbeafe', text: '#1e40af' },
                  'Fine Motor':  { bg: '#dcfce7', text: '#15803d' },
                  'Communication': { bg: '#fef9c3', text: '#854d0e' },
                  'Social':      { bg: '#fce7f3', text: '#9d174d' },
                  'Cognitive':   { bg: '#ede9fe', text: '#5b21b6' },
                }

                return (
                  <div style={S.card}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 600 }}>Milestones reached</h3>
                      <span style={{ fontSize: 13, color: '#888' }}>{marked.length} of {milestoneData.milestones.length}</span>
                    </div>
                    {marked.length === 0 ? (
                      <p style={{ fontSize: 13, color: '#888' }}>No milestones marked yet. The teacher will update this!</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {marked.map(m => {
                          const colors = CATEGORY_COLORS[m.category] || { bg: '#f0f0f0', text: '#333' }
                          return (
                            <div key={m.title} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8 }}>
                              <span style={{ fontSize: 16 }}>✓</span>
                              <span style={{ flex: 1, fontSize: 13, color: '#15803d' }}>{m.title}</span>
                              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, background: colors.bg, color: colors.text }}>{m.category}</span>
                              {m.marked_at && <span style={{ fontSize: 11, color: '#888' }}>{new Date(m.marked_at).toLocaleDateString()}</span>}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })()}
            </div>
          )}

          {/* Photos tab */}
          {activeTab === 'photos' && (
            <div style={S.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>Photo gallery</h3>
                <div>
                  <input ref={fileRef} type="file" accept="image/*" onChange={uploadPhoto} style={{ display: 'none' }} />
                  <button onClick={() => fileRef.current?.click()} style={S.btnPrimary} disabled={uploading}>
                    {uploading ? 'Uploading...' : '+ Add photo'}
                  </button>
                </div>
              </div>
              {photos.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: '#888', fontSize: 13 }}>
                  <p style={{ fontSize: 32, marginBottom: 8 }}>📷</p>
                  <p>No photos yet.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
                  {photos.map(photo => (
                    <a key={photo.id} href={`/uploads/${photo.filename}`} target="_blank" rel="noreferrer"
                      style={{ display: 'block', aspectRatio: '1', borderRadius: 8, overflow: 'hidden', border: '1px solid #eee' }}>
                      <img src={`/uploads/${photo.filename}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Chat tab */}
          {activeTab === 'chat' && (
            <div style={S.card}>
              <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Message the teacher</h3>
              <div style={{ minHeight: 200, maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                {messages.length === 0 && (
                  <p style={{ fontSize: 13, color: '#888', textAlign: 'center', marginTop: 60 }}>No messages yet.</p>
                )}
                {messages.map(msg => {
                  const isMine = msg.sender_id === me?.id
                  return (
                    <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start' }}>
                      <div style={{ maxWidth: '70%', padding: '8px 12px', borderRadius: 10,
                        background: isMine ? '#111' : '#f0f0f0', color: isMine ? '#fff' : '#111', fontSize: 13 }}>
                        {msg.body}
                      </div>
                      <span style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>
                        {isMine ? 'You' : msg.sender_name} · {new Date(msg.created_at).toLocaleString()}
                      </span>
                    </div>
                  )
                })}
              </div>
              <form onSubmit={sendMessage} style={{ display: 'flex', gap: 8 }}>
                <input value={msgText} onChange={e => setMsgText(e.target.value)}
                  placeholder="Type a message to the teacher..."
                  style={{ ...S.input, flex: 1 }} />
                <button type="submit" style={S.btnPrimary} disabled={!msgText.trim()}>Send</button>
              </form>
            </div>
          )}

          {/* Calendar tab */}
          {activeTab === 'calendar' && (() => {
            const TYPE_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
              show_and_tell: { label: 'Show & Tell', color: '#854d0e', bg: '#fef9c3', dot: '#eab308' },
              holiday:       { label: 'Holiday',     color: '#991b1b', bg: '#fee2e2', dot: '#ef4444' },
              playdate:      { label: 'Playdate',    color: '#065f46', bg: '#d1fae5', dot: '#10b981' },
              other:         { label: 'Other',       color: '#1e3a5f', bg: '#dbeafe', dot: '#3b82f6' },
            }
            const upcoming = calEvents.filter(e => e.date >= today).slice(0, 20)
            return (
              <div style={S.card}>
                <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>Upcoming classroom events</h3>
                {upcoming.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#888' }}>No upcoming events.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {upcoming.map(ev => {
                      const cfg = TYPE_CONFIG[ev.type] || TYPE_CONFIG.other
                      const d = new Date(ev.date + 'T12:00:00')
                      return (
                        <div key={ev.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 8, background: cfg.bg, border: `1px solid ${cfg.dot}33` }}>
                          <div style={{ textAlign: 'center', minWidth: 40 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: cfg.color, textTransform: 'uppercase' }}>
                              {d.toLocaleDateString('en-US', { month: 'short' })}
                            </div>
                            <div style={{ fontSize: 20, fontWeight: 700, color: cfg.color, lineHeight: 1 }}>{d.getDate()}</div>
                          </div>
                          <div style={{ flex: 1 }}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: cfg.color }}>{ev.title}</p>
                            <p style={{ fontSize: 11, color: cfg.color, opacity: 0.7, marginTop: 1 }}>{cfg.label}</p>
                          </div>
                          <span style={{ fontSize: 11, color: '#888' }}>
                            {d.toLocaleDateString('en-US', { weekday: 'short' })}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })()}
        </>
      )}
      </div>
    </div>
  )
}
