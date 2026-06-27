import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../../lib/api'
import { getUser } from '../../lib/auth'
import { T } from '../../lib/theme'

interface Convo {
  child_id: number
  child_name: string
  parent_id: number
  parent_name: string
  last_message_at: string
  last_body: string
  unread_count: number
}

interface Message {
  id: number
  sender_id: number
  sender_name: string
  body: string
  created_at: string
}

const S = {
  input: { padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14 },
  btnPrimary: { padding: '8px 20px', background: '#111', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 600 as const },
}

export default function TeacherMailbox() {
  const navigate = useNavigate()
  const me = getUser()
  const [convos, setConvos] = useState<Convo[]>([])
  const [selected, setSelected] = useState<Convo | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [msgText, setMsgText] = useState('')
  const threadRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    apiFetch('/messages/conversations').then(setConvos)
  }, [])

  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight
  }, [messages])

  async function openConvo(convo: Convo) {
    setSelected(convo)
    setMsgText('')
    const msgs = await apiFetch(`/messages/${convo.child_id}`)
    setMessages(msgs)
    // Mark as read locally
    setConvos(prev => prev.map(c => c.child_id === convo.child_id ? { ...c, unread_count: 0 } : c))
  }

  async function send(e: React.FormEvent) {
    e.preventDefault()
    if (!msgText.trim() || !selected) return
    const msg = await apiFetch(`/messages/${selected.child_id}`, {
      method: 'POST',
      body: JSON.stringify({ recipient_id: selected.parent_id, body: msgText }),
    })
    setMessages(prev => [...prev, msg])
    setMsgText('')
    // Update convo list preview
    setConvos(prev => prev.map(c =>
      c.child_id === selected.child_id
        ? { ...c, last_body: msgText, last_message_at: new Date().toISOString() }
        : c
    ))
  }

  const totalUnread = convos.reduce((n, c) => n + c.unread_count, 0)

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', maxWidth: 960, margin: '0 auto' }}>
      {/* Nav */}
      <div style={{ ...T.nav, position: 'relative', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/teacher')} style={T.btnGhost}>← Dashboard</button>
          <span style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>
            💬 Mailbox {totalUnread > 0 && <span style={{ fontSize: 12, background: '#ef4444', color: '#fff', borderRadius: 99, padding: '2px 7px', marginLeft: 4 }}>{totalUnread}</span>}
          </span>
        </div>
        <span style={{ fontSize: 13, color: '#64748b' }}>{me?.name}</span>
      </div>

      {/* Body */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left — conversation list */}
        <div style={{ width: 280, borderRight: '1px solid #ddd', overflowY: 'auto', flexShrink: 0 }}>
          {convos.length === 0 ? (
            <div style={{ padding: 24, color: '#888', fontSize: 13, textAlign: 'center', marginTop: 40 }}>
              <p style={{ fontSize: 28, marginBottom: 8 }}>📭</p>
              <p>No messages yet.</p>
              <p style={{ marginTop: 8 }}>Send the first message from a child's detail page.</p>
            </div>
          ) : convos.map(c => (
            <div key={c.child_id} onClick={() => openConvo(c)}
              style={{
                padding: '14px 16px', cursor: 'pointer', borderBottom: '1px solid #f0f0f0',
                background: selected?.child_id === c.child_id ? '#f9f9f9' : '#fff',
                borderLeft: selected?.child_id === c.child_id ? '3px solid #111' : '3px solid transparent',
              }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 3 }}>
                <span style={{ fontSize: 14, fontWeight: c.unread_count > 0 ? 700 : 500 }}>{c.child_name}</span>
                {c.unread_count > 0 && (
                  <span style={{ fontSize: 11, background: '#111', color: '#fff', borderRadius: 99, padding: '1px 6px', flexShrink: 0 }}>{c.unread_count}</span>
                )}
              </div>
              <p style={{ fontSize: 12, color: '#888', marginBottom: 2 }}>{c.parent_name}</p>
              <p style={{ fontSize: 12, color: '#aaa', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.last_body}</p>
            </div>
          ))}
        </div>

        {/* Right — thread */}
        {!selected ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 32 }}>💬</span>
            <p style={{ fontSize: 14 }}>Select a conversation</p>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Thread header */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #eee', flexShrink: 0 }}>
              <h3 style={{ fontSize: 15, fontWeight: 600 }}>{selected.child_name}</h3>
              <p style={{ fontSize: 12, color: '#888' }}>Parent: {selected.parent_name}</p>
            </div>

            {/* Messages */}
            <div ref={threadRef} style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {messages.length === 0 && (
                <p style={{ fontSize: 13, color: '#aaa', textAlign: 'center', marginTop: 60 }}>No messages yet in this conversation.</p>
              )}
              {messages.map(msg => {
                const isMine = msg.sender_id === me?.id
                return (
                  <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start' }}>
                    <div style={{
                      maxWidth: '65%', padding: '9px 14px', borderRadius: 12,
                      background: isMine ? '#111' : '#f0f0f0',
                      color: isMine ? '#fff' : '#111', fontSize: 14, lineHeight: 1.5
                    }}>
                      {msg.body}
                    </div>
                    <span style={{ fontSize: 11, color: '#bbb', marginTop: 3 }}>
                      {isMine ? 'You' : msg.sender_name} · {new Date(msg.created_at).toLocaleString()}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Compose */}
            <form onSubmit={send} style={{ padding: '12px 20px', borderTop: '1px solid #eee', display: 'flex', gap: 8, flexShrink: 0 }}>
              <input value={msgText} onChange={e => setMsgText(e.target.value)}
                placeholder={`Message ${selected.parent_name} about ${selected.child_name}...`}
                style={{ ...S.input, flex: 1 }} autoFocus />
              <button type="submit" style={S.btnPrimary} disabled={!msgText.trim()}>Send</button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
