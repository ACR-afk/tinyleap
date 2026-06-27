import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../../lib/api'
import { T } from '../../lib/theme'

interface Child {
  id: number
  name: string
  nickname: string
  allergies: string
}

interface FoodAlert {
  id: number
  child_id: number
  child_name: string
  description: string
  allergen_notes: string
  sent_by_name: string
}

type Amount = 'all' | 'most' | 'half' | 'little' | 'none' | ''

const AMOUNTS: { key: Amount; label: string; color: string; bg: string }[] = [
  { key: 'all',    label: '😋 All',    color: '#15803d', bg: '#dcfce7' },
  { key: 'most',   label: '🙂 Most',   color: '#1e40af', bg: '#dbeafe' },
  { key: 'half',   label: '😐 Half',   color: '#854d0e', bg: '#fef9c3' },
  { key: 'little', label: '😟 Little', color: '#9a3412', bg: '#fff7ed' },
  { key: 'none',   label: '❌ None',   color: '#991b1b', bg: '#fee2e2' },
]

const MEAL_TYPES = [
  { key: 'morning_snack',   label: 'Morning Snack',   time: '10:00 AM', emoji: '🍎' },
  { key: 'lunch',           label: 'Lunch',           time: '12:00 PM', emoji: '🍱' },
  { key: 'afternoon_snack', label: 'Afternoon Snack', time: '3:00 PM',  emoji: '🥛' },
]

function todayStr() { return new Date().toISOString().split('T')[0] }

export default function MealLog() {
  const navigate = useNavigate()
  const today = todayStr()

  const [mealType, setMealType] = useState('morning_snack')
  const [children, setChildren] = useState<Child[]>([])
  const [existing, setExisting] = useState<Record<string, Amount>>({}) // key: childId
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [foodAlerts, setFoodAlerts] = useState<FoodAlert[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Load children and today's existing logs + food alerts
  useEffect(() => {
    apiFetch('/children').then(setChildren)
    apiFetch(`/food-alerts?date=${today}`).then(setFoodAlerts).catch(() => {})
  }, [])

  useEffect(() => {
    apiFetch(`/meal-logs?date=${today}`).then((logs: any[]) => {
      const amounts: Record<string, Amount> = {}
      const notesMap: Record<string, string> = {}
      logs.filter(l => l.meal_type === mealType).forEach(l => {
        amounts[l.child_id] = l.amount_eaten
        notesMap[l.child_id] = l.notes || ''
      })
      setExisting(amounts)
      setNotes(notesMap)
    })
    setSaved(false)
  }, [mealType])

  function setAmount(childId: number, amount: Amount) {
    setExisting(prev => ({ ...prev, [childId]: amount }))
    setSaved(false)
  }

  async function saveAll() {
    setSaving(true)
    const logs = children
      .filter(c => existing[c.id])
      .map(c => ({
        child_id: c.id,
        date: today,
        meal_type: mealType,
        amount_eaten: existing[c.id],
        notes: notes[c.id] || '',
      }))

    await apiFetch('/meal-logs/batch', {
      method: 'POST',
      body: JSON.stringify({ logs }),
    })
    setSaving(false)
    setSaved(true)
  }

  const currentMeal = MEAL_TYPES.find(m => m.key === mealType)!
  const loggedCount = children.filter(c => existing[c.id]).length
  const alertsForMeal = foodAlerts // food alerts are date-level, show all

  return (
    <div style={{ minHeight: '100vh' }}>
      <div style={T.nav}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/teacher')} style={T.btnGhost}>← Dashboard</button>
          <span style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>🍽️ Meal Log</span>
        </div>
        <span style={{ fontSize: 13, color: '#64748b' }}>{today}</span>
      </div>
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '0 24px 40px' }}>

      {/* Meal type selector */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {MEAL_TYPES.map(mt => (
          <button key={mt.key} onClick={() => setMealType(mt.key)}
            style={{ flex: 1, padding: '14px 0', borderRadius: 10, border: '2px solid', cursor: 'pointer', fontSize: 14, fontWeight: 600,
              borderColor: mealType === mt.key ? '#111' : '#e5e7eb',
              background: mealType === mt.key ? '#111' : '#fff',
              color: mealType === mt.key ? '#fff' : '#555' }}>
            {mt.emoji} {mt.label}
            <div style={{ fontSize: 11, fontWeight: 400, marginTop: 2, opacity: 0.7 }}>{mt.time}</div>
          </button>
        ))}
      </div>

      {/* Food alerts */}
      {alertsForMeal.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          {alertsForMeal.map(alert => (
            <div key={alert.id} style={{ padding: '10px 14px', background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 8, marginBottom: 8, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 18 }}>🏠</span>
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#9a3412' }}>{alert.child_name} — food from home today</p>
                <p style={{ fontSize: 13, color: '#7c3620' }}>{alert.description}</p>
                {alert.allergen_notes && <p style={{ fontSize: 12, color: '#b45309', marginTop: 2 }}>⚠ {alert.allergen_notes}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Children meal list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
        {children.map(child => {
          const selected = existing[child.id] || ''
          const hasAlert = foodAlerts.some(a => a.child_id === child.id)

          return (
            <div key={child.id} style={{ background: '#fff', border: '1px solid #eee', borderRadius: 12, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: '#5b21b6', flexShrink: 0 }}>
                  {child.name[0]}
                </div>
                <div>
                  <span style={{ fontWeight: 600, fontSize: 15 }}>{child.name}</span>
                  {child.nickname && <span style={{ fontSize: 12, color: '#888', marginLeft: 6 }}>({child.nickname})</span>}
                  {child.allergies && <span style={{ fontSize: 11, color: '#b45309', marginLeft: 8 }}>⚠ {child.allergies}</span>}
                  {hasAlert && <span style={{ fontSize: 11, color: '#9a3412', marginLeft: 8, background: '#fff7ed', padding: '1px 6px', borderRadius: 99 }}>🏠 Home food</span>}
                </div>
              </div>

              {/* Amount chips */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: selected ? 10 : 0 }}>
                {AMOUNTS.map(a => (
                  <button key={a.key} onClick={() => setAmount(child.id, selected === a.key ? '' : a.key)}
                    style={{ padding: '7px 12px', borderRadius: 8, border: '2px solid', cursor: 'pointer', fontSize: 13, fontWeight: 500,
                      borderColor: selected === a.key ? a.color : '#e5e7eb',
                      background: selected === a.key ? a.bg : '#fafafa',
                      color: selected === a.key ? a.color : '#888' }}>
                    {a.label}
                  </button>
                ))}
              </div>

              {/* Optional note — only show if a status is selected */}
              {selected && (
                <input value={notes[child.id] || ''} onChange={e => setNotes(prev => ({ ...prev, [child.id]: e.target.value }))}
                  placeholder="Note (optional)..."
                  style={{ width: '100%', padding: '6px 10px', border: '1px solid #eee', borderRadius: 6, fontSize: 13, marginTop: 4, boxSizing: 'border-box' }} />
              )}
            </div>
          )
        })}
      </div>

      {/* Save bar */}
      <div style={{ position: 'sticky', bottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', border: '1px solid #ddd', borderRadius: 12, padding: '14px 20px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <span style={{ fontSize: 13, color: '#666' }}>
          {loggedCount} of {children.length} children logged for {currentMeal.label}
        </span>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {saved && <span style={{ fontSize: 13, color: '#16a34a', fontWeight: 500 }}>✓ Saved</span>}
          <button onClick={saveAll} disabled={saving || loggedCount === 0}
            style={{ padding: '10px 28px', background: loggedCount > 0 ? '#111' : '#ccc', color: '#fff', border: 'none', borderRadius: 8, cursor: loggedCount > 0 ? 'pointer' : 'not-allowed', fontSize: 14, fontWeight: 600 }}>
            {saving ? 'Saving...' : 'Save all'}
          </button>
        </div>
      </div>
      </div>
    </div>
  )
}
