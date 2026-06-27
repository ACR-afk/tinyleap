import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../../lib/api'
import { getUser } from '../../lib/auth'
import { T } from '../../lib/theme'

interface Photo {
  id: number
  filename: string
  child_id: number
  child_name: string
  created_at: string
}

function monthLabel(dateStr: string) {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export default function TeacherGallery() {
  const navigate = useNavigate()
  const me = getUser()
  const [photos, setPhotos] = useState<Photo[]>([])
  const [filter, setFilter] = useState<string>('all')
  const [lightbox, setLightbox] = useState<Photo | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch('/photos').then(setPhotos).finally(() => setLoading(false))
  }, [])

  // Unique children for filter dropdown
  const children = Array.from(
    new Map(photos.map(p => [p.child_id, p.child_name])).entries()
  ).map(([id, name]) => ({ id, name }))

  const filtered = filter === 'all' ? photos : photos.filter(p => String(p.child_id) === filter)

  // Group by month
  const byMonth: Record<string, Photo[]> = {}
  filtered.forEach(p => {
    const label = monthLabel(p.created_at)
    if (!byMonth[label]) byMonth[label] = []
    byMonth[label].push(p)
  })

  return (
    <div style={{ minHeight: '100vh' }}>
      <div style={T.nav}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/teacher')} style={T.btnGhost}>← Dashboard</button>
          <span style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>📷 Gallery</span>
        </div>
        <span style={{ fontSize: 13, color: '#64748b' }}>{me?.name}</span>
      </div>
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px 40px' }}>

      {/* Filter bar */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: 13, color: '#666' }}>Filter:</span>
        {[{ id: 'all', name: 'All children' }, ...children.map(c => ({ id: String(c.id), name: c.name }))].map(opt => (
          <button key={opt.id} onClick={() => setFilter(opt.id)}
            style={{ padding: '5px 14px', borderRadius: 99, border: 'none', cursor: 'pointer', fontSize: 13,
              background: filter === opt.id ? '#111' : '#f0f0f0',
              color: filter === opt.id ? '#fff' : '#333' }}>
            {opt.name}
          </button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 13, color: '#888' }}>{filtered.length} photo{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {loading && <p style={{ color: '#888', fontSize: 13 }}>Loading...</p>}

      {!loading && filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#888' }}>
          <p style={{ fontSize: 40, marginBottom: 12 }}>📷</p>
          <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>No photos yet</p>
          <p style={{ fontSize: 13 }}>Upload photos from each child's detail page.</p>
        </div>
      )}

      {/* Month groups */}
      {Object.entries(byMonth).map(([month, monthPhotos]) => (
        <div key={month} style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600 }}>{month}</h2>
            <span style={{ fontSize: 12, color: '#aaa' }}>{monthPhotos.length} photo{monthPhotos.length !== 1 ? 's' : ''}</span>
            <div style={{ flex: 1, height: 1, background: '#eee' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
            {monthPhotos.map(photo => (
              <div key={photo.id} onClick={() => setLightbox(photo)}
                style={{ cursor: 'pointer', borderRadius: 8, overflow: 'hidden', border: '1px solid #eee', position: 'relative', aspectRatio: '1' }}>
                <img src={`/uploads/${photo.filename}`} alt={photo.child_name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                <div style={{
                  position: 'absolute', bottom: 0, left: 0, right: 0,
                  background: 'linear-gradient(transparent, rgba(0,0,0,0.55))',
                  padding: '20px 8px 6px', color: '#fff', fontSize: 12, fontWeight: 600
                }}>
                  {photo.child_name}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 }}>
          <img src={`/uploads/${lightbox.filename}`} alt={lightbox.child_name}
            style={{ maxWidth: '90vw', maxHeight: '80vh', objectFit: 'contain', borderRadius: 8 }} />
          <p style={{ color: '#fff', marginTop: 14, fontSize: 14, fontWeight: 600 }}>{lightbox.child_name}</p>
          <p style={{ color: '#aaa', fontSize: 12, marginTop: 4 }}>{new Date(lightbox.created_at).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          <button onClick={() => setLightbox(null)}
            style={{ marginTop: 16, padding: '8px 24px', background: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}>Close</button>
        </div>
      )}
      </div>
    </div>
  )
}
