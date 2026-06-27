import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../../lib/api'
import { getUser } from '../../lib/auth'
import { T } from '../../lib/theme'

interface CalEvent {
  id: number; title: string; date: string; type: string
}

const TYPE_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  show_and_tell: { label: 'Show & Tell', color: '#854d0e', bg: '#fef9c3', dot: '#eab308' },
  holiday:       { label: 'Holiday',     color: '#991b1b', bg: '#fee2e2', dot: '#ef4444' },
  playdate:      { label: 'Playdate',    color: '#065f46', bg: '#d1fae5', dot: '#10b981' },
  other:         { label: 'Other',       color: '#1e3a5f', bg: '#dbeafe', dot: '#3b82f6' },
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

function monthStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function todayStr() { return new Date().toISOString().split('T')[0] }

export default function TeacherCalendar() {
  const navigate = useNavigate()
  const me = getUser()
  const [viewDate, setViewDate] = useState(new Date())
  const [events, setEvents] = useState<CalEvent[]>([])
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [formTitle, setFormTitle] = useState('')
  const [formType, setFormType] = useState('other')
  const [formError, setFormError] = useState('')

  const month = monthStr(viewDate)

  useEffect(() => {
    apiFetch(`/calendar?month=${month}`).then(setEvents)
  }, [month])

  // Build the grid: fill leading/trailing blank days
  function buildGrid() {
    const year = viewDate.getFullYear()
    const mon = viewDate.getMonth()
    const firstDay = new Date(year, mon, 1).getDay() // 0=Sun
    const daysInMonth = new Date(year, mon + 1, 0).getDate()
    const cells: (string | null)[] = []
    for (let i = 0; i < firstDay; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${year}-${String(mon + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
    }
    // pad to complete last row
    while (cells.length % 7 !== 0) cells.push(null)
    return cells
  }

  const grid = buildGrid()
  const eventsByDay: Record<string, CalEvent[]> = {}
  events.forEach(e => {
    if (!eventsByDay[e.date]) eventsByDay[e.date] = []
    eventsByDay[e.date].push(e)
  })

  const selectedEvents = selectedDay ? (eventsByDay[selectedDay] || []) : []
  const today = todayStr()

  function prevMonth() {
    const d = new Date(viewDate)
    d.setMonth(d.getMonth() - 1)
    setViewDate(d)
    setSelectedDay(null)
  }
  function nextMonth() {
    const d = new Date(viewDate)
    d.setMonth(d.getMonth() + 1)
    setViewDate(d)
    setSelectedDay(null)
  }

  async function addEvent(e: React.FormEvent) {
    e.preventDefault()
    if (!formTitle.trim() || !selectedDay) return
    setFormError('')
    try {
      const ev = await apiFetch('/calendar', {
        method: 'POST',
        body: JSON.stringify({ title: formTitle, date: selectedDay, type: formType }),
      })
      setEvents(prev => [...prev, ev])
      setFormTitle('')
      setShowForm(false)
    } catch (err: any) {
      setFormError(err.message)
    }
  }

  async function deleteEvent(id: number) {
    await apiFetch(`/calendar/${id}`, { method: 'DELETE' })
    setEvents(prev => prev.filter(e => e.id !== id))
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <div style={T.nav}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/teacher')} style={T.btnGhost}>← Dashboard</button>
          <span style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>📅 Calendar</span>
        </div>
        <span style={{ fontSize: 13, color: '#64748b' }}>{me?.name}</span>
      </div>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px 40px' }}>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
          <span key={key} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#555' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: cfg.dot, display: 'inline-block' }} />
            {cfg.label}
          </span>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 }}>
        {/* Calendar grid */}
        <div>
          {/* Month header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <button onClick={prevMonth} style={{ padding: '6px 14px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: '#fff', fontSize: 16 }}>‹</button>
            <h2 style={{ fontSize: 18, fontWeight: 600 }}>{MONTHS[viewDate.getMonth()]} {viewDate.getFullYear()}</h2>
            <button onClick={nextMonth} style={{ padding: '6px 14px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: '#fff', fontSize: 16 }}>›</button>
          </div>

          {/* Day headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, marginBottom: 2 }}>
            {DAYS.map(d => (
              <div key={d} style={{ textAlign: 'center', fontSize: 12, fontWeight: 600, color: '#888', padding: '6px 0' }}>{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
            {grid.map((dateStr, i) => {
              if (!dateStr) return <div key={i} />
              const dayEvents = eventsByDay[dateStr] || []
              const isToday = dateStr === today
              const isSelected = dateStr === selectedDay
              return (
                <div key={dateStr} onClick={() => { setSelectedDay(dateStr); setShowForm(false) }}
                  style={{
                    minHeight: 64, padding: 6, borderRadius: 6, cursor: 'pointer', border: '1px solid',
                    borderColor: isSelected ? '#111' : isToday ? '#a78bfa' : '#e5e7eb',
                    background: isSelected ? '#f9f9f9' : isToday ? '#faf5ff' : '#fff',
                  }}>
                  <div style={{ fontSize: 13, fontWeight: isToday ? 700 : 400, color: isToday ? '#5b21b6' : '#333', marginBottom: 4 }}>
                    {parseInt(dateStr.split('-')[2], 10)}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                    {dayEvents.slice(0, 3).map(ev => (
                      <span key={ev.id} style={{ width: 8, height: 8, borderRadius: '50%', background: TYPE_CONFIG[ev.type]?.dot || '#888' }} title={ev.title} />
                    ))}
                    {dayEvents.length > 3 && <span style={{ fontSize: 9, color: '#888' }}>+{dayEvents.length - 3}</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Side panel */}
        <div>
          {!selectedDay ? (
            <div style={{ background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 16, color: '#888', fontSize: 13, textAlign: 'center', marginTop: 48 }}>
              Click any day to see or add events
            </div>
          ) : (
            <div style={{ background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>
                  {new Date(selectedDay + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </h3>
                <button onClick={() => { setShowForm(!showForm); setFormTitle(''); setFormError('') }}
                  style={{ fontSize: 12, padding: '4px 10px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', background: showForm ? '#f0f0f0' : '#111', color: showForm ? '#333' : '#fff' }}>
                  {showForm ? 'Cancel' : '+ Add'}
                </button>
              </div>

              {/* Add event form */}
              {showForm && (
                <form onSubmit={addEvent} style={{ marginBottom: 14, padding: 12, background: '#f9f9f9', borderRadius: 6 }}>
                  <input value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder="Event name"
                    style={{ width: '100%', padding: '7px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13, marginBottom: 8, boxSizing: 'border-box' }} />
                  <select value={formType} onChange={e => setFormType(e.target.value)}
                    style={{ width: '100%', padding: '7px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 13, marginBottom: 8, boxSizing: 'border-box', background: '#fff' }}>
                    {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
                      <option key={key} value={key}>{cfg.label}</option>
                    ))}
                  </select>
                  {formError && <p style={{ fontSize: 12, color: 'red', marginBottom: 6 }}>{formError}</p>}
                  <button type="submit" style={{ width: '100%', padding: '7px 0', background: '#111', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}>Save event</button>
                </form>
              )}

              {/* Events list */}
              {selectedEvents.length === 0 ? (
                <p style={{ fontSize: 13, color: '#aaa' }}>No events. Click + Add to create one.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {selectedEvents.map(ev => {
                    const cfg = TYPE_CONFIG[ev.type] || TYPE_CONFIG.other
                    return (
                      <div key={ev.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 6, background: cfg.bg }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
                        <span style={{ fontSize: 13, color: cfg.color, flex: 1 }}>{ev.title}</span>
                        <span style={{ fontSize: 11, color: cfg.color, opacity: 0.7 }}>{cfg.label}</span>
                        <button onClick={() => deleteEvent(ev.id)}
                          style={{ fontSize: 14, background: 'none', border: 'none', cursor: 'pointer', color: cfg.color, opacity: 0.5, padding: '0 2px', lineHeight: 1 }}
                          title="Remove">×</button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Upcoming events */}
          <div style={{ background: '#fff', border: '1px solid #ddd', borderRadius: 8, padding: 16, marginTop: 14 }}>
            <h3 style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: '#888', textTransform: 'uppercase', letterSpacing: 0.5 }}>This month</h3>
            {events.length === 0 ? (
              <p style={{ fontSize: 13, color: '#aaa' }}>No events this month.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {events.map(ev => {
                  const cfg = TYPE_CONFIG[ev.type] || TYPE_CONFIG.other
                  const d = new Date(ev.date + 'T12:00:00')
                  return (
                    <div key={ev.id} onClick={() => setSelectedDay(ev.date)}
                      style={{ display: 'flex', gap: 10, cursor: 'pointer', padding: '5px 0', borderBottom: '1px solid #f0f0f0' }}>
                      <span style={{ fontSize: 12, color: '#888', minWidth: 30, fontWeight: 600 }}>
                        {String(d.getDate()).padStart(2, '0')}
                      </span>
                      <span style={{ fontSize: 12, color: cfg.color }}>{ev.title}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}
