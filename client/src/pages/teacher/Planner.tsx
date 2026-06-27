import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../../lib/api'
import { getUser } from '../../lib/auth'
import { T } from '../../lib/theme'

interface MealSlot {
  id: number
  week_of: string
  day_of_week: number
  meal_type: string
  description: string
  allergens: string
}

interface Activity {
  id: number
  date: string
  title: string
  description: string
  start_time: string
  end_time: string
  category: string
  milestone_category: string
}

// ── helpers ───────────────────────────────────────────────────────────────────

function getMonday(d: Date) {
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const mon = new Date(d)
  mon.setDate(d.getDate() + diff)
  return mon
}

function dateStr(d: Date) { return d.toISOString().split('T')[0] }
function todayStr()        { return dateStr(new Date()) }

function addDays(d: Date, n: number) {
  const r = new Date(d); r.setDate(r.getDate() + n); return r
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const DAY_NUMS = [1, 2, 3, 4, 5] // 1=Mon…5=Fri in JS getDay()

const MEAL_TYPES = [
  { key: 'morning_snack',    label: 'Morning Snack',    time: '10:00 AM', emoji: '🍎' },
  { key: 'lunch',            label: 'Lunch',            time: '12:00 PM', emoji: '🍱' },
  { key: 'afternoon_snack',  label: 'Afternoon Snack',  time: '3:00 PM',  emoji: '🥛' },
]

const CATEGORIES = [
  { key: 'art',     label: '🎨 Art'         },
  { key: 'music',   label: '🎵 Music'       },
  { key: 'outdoor', label: '🌳 Outdoor Play' },
  { key: 'reading', label: '📚 Reading'     },
  { key: 'science', label: '🔬 Science'     },
  { key: 'math',    label: '🔢 Math'        },
  { key: 'social',  label: '🤝 Social'      },
  { key: 'other',   label: '✨ Other'       },
]

const CAT_COLORS: Record<string, { bg: string; text: string }> = {
  art:     { bg: '#fce7f3', text: '#9d174d' },
  music:   { bg: '#ede9fe', text: '#5b21b6' },
  outdoor: { bg: '#dcfce7', text: '#15803d' },
  reading: { bg: '#dbeafe', text: '#1e40af' },
  science: { bg: '#d1fae5', text: '#065f46' },
  math:    { bg: '#fef9c3', text: '#854d0e' },
  social:  { bg: '#fee2e2', text: '#991b1b' },
  other:   { bg: '#f0f0f0', text: '#555'    },
}

// ── component ─────────────────────────────────────────────────────────────────

export default function Planner() {
  const navigate = useNavigate()
  const me = getUser()

  const [weekStart, setWeekStart] = useState<Date>(getMonday(new Date()))
  const [selectedDay, setSelectedDay] = useState<Date>(new Date())
  const [meals, setMeals] = useState<MealSlot[]>([])
  const [activities, setActivities] = useState<Activity[]>([])

  // Meal form state (keyed by "day-mealtype" to allow one open at a time)
  const [mealForm, setMealForm] = useState<{ day: number; type: string } | null>(null)
  const [mealDesc, setMealDesc] = useState('')
  const [mealAllergens, setMealAllergens] = useState('')

  // Activity form
  const [showActivityForm, setShowActivityForm] = useState(false)
  const [actTitle, setActTitle] = useState('')
  const [actDesc, setActDesc]   = useState('')
  const [actStart, setActStart] = useState('')
  const [actEnd, setActEnd]     = useState('')
  const [actCat, setActCat]     = useState('other')

  const week = dateStr(weekStart)
  const selDay = dateStr(selectedDay)

  useEffect(() => {
    apiFetch(`/meals?week=${week}`).then(setMeals)
  }, [week])

  useEffect(() => {
    apiFetch(`/activities?date=${selDay}`).then(setActivities)
  }, [selDay])

  // ── meal helpers ──────────────────────────────────────────────────────────

  function getMeal(dayNum: number, mealType: string) {
    return meals.find(m => m.day_of_week === dayNum && m.meal_type === mealType) || null
  }

  function openMealForm(day: number, type: string) {
    const existing = getMeal(day, type)
    setMealDesc(existing?.description || '')
    setMealAllergens(existing?.allergens || '')
    setMealForm({ day, type })
  }

  async function saveMeal(e: React.FormEvent) {
    e.preventDefault()
    if (!mealForm || !mealDesc.trim()) return
    const saved = await apiFetch('/meals', {
      method: 'POST',
      body: JSON.stringify({ week_of: week, day_of_week: mealForm.day, meal_type: mealForm.type, description: mealDesc, allergens: mealAllergens }),
    })
    setMeals(prev => {
      const filtered = prev.filter(m => !(m.day_of_week === mealForm.day && m.meal_type === mealForm.type))
      return [...filtered, saved]
    })
    setMealForm(null)
    setMealDesc(''); setMealAllergens('')
  }

  async function deleteMeal(id: number) {
    await apiFetch(`/meals/${id}`, { method: 'DELETE' })
    setMeals(prev => prev.filter(m => m.id !== id))
  }

  // ── activity helpers ──────────────────────────────────────────────────────

  async function saveActivity(e: React.FormEvent) {
    e.preventDefault()
    if (!actTitle.trim()) return
    const saved = await apiFetch('/activities', {
      method: 'POST',
      body: JSON.stringify({ date: selDay, title: actTitle, description: actDesc, start_time: actStart, end_time: actEnd, category: actCat }),
    })
    setActivities(prev => [...prev, saved])
    setShowActivityForm(false)
    setActTitle(''); setActDesc(''); setActStart(''); setActEnd(''); setActCat('other')
  }

  async function deleteActivity(id: number) {
    await apiFetch(`/activities/${id}`, { method: 'DELETE' })
    setActivities(prev => prev.filter(a => a.id !== id))
  }

  // ── week nav ──────────────────────────────────────────────────────────────

  const weekDates = DAY_NUMS.map((_, i) => addDays(weekStart, i))
  const weekLabel = `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${addDays(weekStart, 4).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <div style={{ minHeight: '100vh' }}>
      <div style={T.nav}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/teacher')} style={T.btnGhost}>← Dashboard</button>
          <span style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>📋 Weekly Planner</span>
        </div>
        <span style={{ fontSize: 13, color: '#64748b' }}>{me?.name}</span>
      </div>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 40px' }}>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>

        {/* ── LEFT: Meal Menu ──────────────────────────────────────────────── */}
        <div>
          {/* Week navigation */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600 }}>🍽️ Meal Menu</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button onClick={() => setWeekStart(addDays(weekStart, -7))}
                style={{ padding: '5px 12px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: '#fff' }}>‹</button>
              <span style={{ fontSize: 13, fontWeight: 500, color: '#555' }}>{weekLabel}</span>
              <button onClick={() => setWeekStart(addDays(weekStart, 7))}
                style={{ padding: '5px 12px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: '#fff' }}>›</button>
              <button onClick={() => setWeekStart(getMonday(new Date()))}
                style={{ padding: '5px 12px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: '#fff', fontSize: 12, color: '#666' }}>
                This week
              </button>
            </div>
          </div>

          {/* Grid */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ width: 120, padding: '8px 10px', textAlign: 'left', fontSize: 12, color: '#888', fontWeight: 600, borderBottom: '2px solid #eee' }}>Meal</th>
                  {DAYS.map((day, i) => {
                    const d = weekDates[i]
                    const isToday = dateStr(d) === todayStr()
                    return (
                      <th key={day} style={{ padding: '8px 10px', textAlign: 'center', fontSize: 13, fontWeight: 600, borderBottom: '2px solid #eee',
                        color: isToday ? '#5b21b6' : '#333', background: isToday ? '#faf5ff' : 'transparent' }}>
                        {day}
                        <div style={{ fontSize: 11, fontWeight: 400, color: '#aaa' }}>
                          {d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {MEAL_TYPES.map(mt => (
                  <tr key={mt.key}>
                    <td style={{ padding: '10px 10px', borderBottom: '1px solid #f0f0f0', verticalAlign: 'top' }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{mt.emoji} {mt.label}</div>
                      <div style={{ fontSize: 11, color: '#aaa' }}>{mt.time}</div>
                    </td>
                    {DAY_NUMS.map((dayNum, di) => {
                      const meal = getMeal(dayNum, mt.key)
                      const isEditing = mealForm?.day === dayNum && mealForm?.type === mt.key
                      return (
                        <td key={dayNum} style={{ padding: '8px 6px', borderBottom: '1px solid #f0f0f0', verticalAlign: 'top', background: dateStr(weekDates[di]) === todayStr() ? '#faf5ff' : 'transparent' }}>
                          {isEditing ? (
                            <form onSubmit={saveMeal} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <input autoFocus value={mealDesc} onChange={e => setMealDesc(e.target.value)}
                                placeholder="What's being served?"
                                style={{ padding: '6px 8px', border: '1px solid #a78bfa', borderRadius: 6, fontSize: 12, width: '100%', boxSizing: 'border-box' }} />
                              <input value={mealAllergens} onChange={e => setMealAllergens(e.target.value)}
                                placeholder="Allergens (optional)"
                                style={{ padding: '6px 8px', border: '1px solid #ddd', borderRadius: 6, fontSize: 12, width: '100%', boxSizing: 'border-box' }} />
                              <div style={{ display: 'flex', gap: 4 }}>
                                <button type="submit" style={{ flex: 1, padding: '5px 0', background: '#111', color: '#fff', border: 'none', borderRadius: 5, cursor: 'pointer', fontSize: 12 }}>Save</button>
                                <button type="button" onClick={() => setMealForm(null)} style={{ padding: '5px 8px', border: '1px solid #ddd', borderRadius: 5, cursor: 'pointer', fontSize: 12, background: '#fff' }}>✕</button>
                              </div>
                            </form>
                          ) : meal ? (
                            <div style={{ background: '#f9f9f9', borderRadius: 8, padding: '8px 10px', position: 'relative' }}>
                              <p style={{ fontSize: 12, color: '#333', marginBottom: meal.allergens ? 3 : 0 }}>{meal.description}</p>
                              {meal.allergens && <p style={{ fontSize: 11, color: '#b45309' }}>⚠ {meal.allergens}</p>}
                              <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                                <button onClick={() => openMealForm(dayNum, mt.key)}
                                  style={{ fontSize: 11, padding: '2px 8px', border: '1px solid #ddd', borderRadius: 4, cursor: 'pointer', background: '#fff' }}>Edit</button>
                                <button onClick={() => deleteMeal(meal.id)}
                                  style={{ fontSize: 11, padding: '2px 6px', border: '1px solid #fca5a5', borderRadius: 4, cursor: 'pointer', background: '#fff', color: '#dc2626' }}>✕</button>
                              </div>
                            </div>
                          ) : (
                            <button onClick={() => openMealForm(dayNum, mt.key)}
                              style={{ width: '100%', padding: '20px 0', border: '2px dashed #e5e7eb', borderRadius: 8, cursor: 'pointer', background: 'transparent', color: '#ccc', fontSize: 18 }}>
                              +
                            </button>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── RIGHT: Daily Activities ──────────────────────────────────────── */}
        <div>
          {/* Day selector */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600 }}>🎯 Activities</h2>
            <input type="date" value={selDay} onChange={e => setSelectedDay(new Date(e.target.value + 'T12:00:00'))}
              style={{ padding: '5px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13 }} />
          </div>

          {/* Add activity button */}
          {!showActivityForm && (
            <button onClick={() => setShowActivityForm(true)}
              style={{ width: '100%', padding: '12px 0', border: '2px dashed #e5e7eb', borderRadius: 10, cursor: 'pointer', background: 'transparent', color: '#888', fontSize: 14, marginBottom: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <span style={{ fontSize: 20 }}>+</span> Add activity
            </button>
          )}

          {/* Activity form */}
          {showActivityForm && (
            <form onSubmit={saveActivity} style={{ background: '#fff', border: '1px solid #ddd', borderRadius: 10, padding: 16, marginBottom: 14 }}>
              <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: '#333' }}>New activity for {new Date(selDay + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</p>

              <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>Activity name *</label>
              <input autoFocus value={actTitle} onChange={e => setActTitle(e.target.value)} placeholder="e.g. Finger painting"
                style={{ width: '100%', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13, marginBottom: 10, boxSizing: 'border-box' }} />

              <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>Category</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                {CATEGORIES.map(c => (
                  <button key={c.key} type="button" onClick={() => setActCat(c.key)}
                    style={{ padding: '5px 10px', borderRadius: 99, border: 'none', cursor: 'pointer', fontSize: 12,
                      background: actCat === c.key ? '#111' : '#f0f0f0',
                      color: actCat === c.key ? '#fff' : '#333' }}>
                    {c.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
                <div>
                  <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>Start time</label>
                  <input type="time" value={actStart} onChange={e => setActStart(e.target.value)}
                    style={{ width: '100%', padding: '7px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>End time</label>
                  <input type="time" value={actEnd} onChange={e => setActEnd(e.target.value)}
                    style={{ width: '100%', padding: '7px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
                </div>
              </div>

              <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 3 }}>Description / notes</label>
              <textarea value={actDesc} onChange={e => setActDesc(e.target.value)} placeholder="What will the children do? Any materials needed?"
                style={{ width: '100%', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13, minHeight: 70, resize: 'vertical', marginBottom: 12, boxSizing: 'border-box' }} />

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={() => setShowActivityForm(false)}
                  style={{ flex: 1, padding: '9px 0', border: '1px solid #ddd', borderRadius: 8, cursor: 'pointer', background: '#fff', fontSize: 13 }}>Cancel</button>
                <button type="submit" disabled={!actTitle.trim()}
                  style={{ flex: 2, padding: '9px 0', background: actTitle.trim() ? '#111' : '#ccc', color: '#fff', border: 'none', borderRadius: 8, cursor: actTitle.trim() ? 'pointer' : 'not-allowed', fontSize: 13, fontWeight: 600 }}>
                  Add activity
                </button>
              </div>
            </form>
          )}

          {/* Activities list */}
          {activities.length === 0 && !showActivityForm && (
            <div style={{ textAlign: 'center', padding: '30px 0', color: '#bbb', fontSize: 13 }}>
              <p style={{ fontSize: 28, marginBottom: 8 }}>🗓️</p>
              <p>No activities planned yet.</p>
              <p style={{ marginTop: 4, fontSize: 12 }}>Click + to add the first one.</p>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {activities.map(act => {
              const colors = CAT_COLORS[act.category] || CAT_COLORS.other
              return (
                <div key={act.id} style={{ background: '#fff', border: '1px solid #eee', borderRadius: 10, padding: 14, borderLeft: `4px solid ${colors.text}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <div>
                      <span style={{ fontSize: 14, fontWeight: 600, color: '#111' }}>{act.title}</span>
                      {(act.start_time || act.end_time) && (
                        <span style={{ fontSize: 12, color: '#888', marginLeft: 8 }}>
                          {act.start_time}{act.start_time && act.end_time ? ' – ' : ''}{act.end_time}
                        </span>
                      )}
                    </div>
                    <button onClick={() => deleteActivity(act.id)}
                      style={{ fontSize: 16, background: 'none', border: 'none', cursor: 'pointer', color: '#ccc', lineHeight: 1, padding: '0 2px' }}>×</button>
                  </div>
                  <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, background: colors.bg, color: colors.text }}>
                    {CATEGORIES.find(c => c.key === act.category)?.label || act.category}
                  </span>
                  {act.description && <p style={{ fontSize: 13, color: '#555', marginTop: 8, lineHeight: 1.5 }}>{act.description}</p>}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}
