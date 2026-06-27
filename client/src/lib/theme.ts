// Shared glassmorphism design system

export const T = {
  // Cards
  card: {
    background: 'rgba(255,255,255,0.06)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 14,
    padding: 20,
    marginBottom: 16,
  } as React.CSSProperties,

  cardFlush: {
    background: 'rgba(255,255,255,0.06)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  } as React.CSSProperties,

  // Navigation bar
  nav: {
    background: 'rgba(10,5,25,0.55)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
    padding: '14px 24px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'sticky',
    top: 0,
    zIndex: 100,
    marginBottom: 28,
  } as React.CSSProperties,

  // Inputs
  input: {
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: 8,
    color: '#f1f5f9',
    padding: '10px 14px',
    fontSize: 14,
    width: '100%',
    boxSizing: 'border-box',
    outline: 'none',
  } as React.CSSProperties,

  select: {
    background: 'rgba(20,10,50,0.8)',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: 8,
    color: '#f1f5f9',
    padding: '9px 12px',
    fontSize: 13,
    width: '100%',
    boxSizing: 'border-box',
  } as React.CSSProperties,

  // Buttons
  btnPrimary: {
    background: 'linear-gradient(135deg, #7c3aed 0%, #0d9488 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    padding: '10px 24px',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
    letterSpacing: '0.01em',
  } as React.CSSProperties,

  btnGhost: {
    background: 'rgba(255,255,255,0.08)',
    color: '#e2e8f0',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 8,
    padding: '8px 16px',
    cursor: 'pointer',
    fontSize: 13,
  } as React.CSSProperties,

  btnSuccess: {
    background: 'rgba(34,197,94,0.18)',
    color: '#4ade80',
    border: '1px solid rgba(34,197,94,0.3)',
    borderRadius: 8,
    padding: '8px 16px',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 600,
  } as React.CSSProperties,

  btnDanger: {
    background: 'rgba(239,68,68,0.15)',
    color: '#fca5a5',
    border: '1px solid rgba(239,68,68,0.25)',
    borderRadius: 8,
    padding: '8px 16px',
    cursor: 'pointer',
    fontSize: 13,
  } as React.CSSProperties,

  // Typography
  text: '#f1f5f9' as string,
  textMuted: '#94a3b8' as string,
  textFaint: '#64748b' as string,

  // Accents
  purple: '#a78bfa' as string,
  teal: '#6ee7b7' as string,

  // Inline tag/badge
  tag: {
    fontSize: 11,
    padding: '3px 10px',
    borderRadius: 99,
    background: 'rgba(255,255,255,0.1)',
    color: '#cbd5e1',
    display: 'inline-block',
    marginRight: 4,
  } as React.CSSProperties,

  // Divider
  divider: '1px solid rgba(255,255,255,0.08)' as string,

  // Row highlight
  rowHover: 'rgba(255,255,255,0.04)' as string,
}

// Status badge helpers
export const statusBadge = (status: string): React.CSSProperties => {
  const map: Record<string, React.CSSProperties> = {
    present: { background: 'rgba(34,197,94,0.15)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.3)', padding: '2px 10px', borderRadius: 99, fontSize: 12 },
    absent:  { background: 'rgba(239,68,68,0.15)',  color: '#fca5a5', border: '1px solid rgba(239,68,68,0.3)',  padding: '2px 10px', borderRadius: 99, fontSize: 12 },
    paid:    { background: 'rgba(34,197,94,0.15)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.3)', padding: '2px 10px', borderRadius: 99, fontSize: 12 },
    pending: { background: 'rgba(251,191,36,0.15)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.3)', padding: '2px 10px', borderRadius: 99, fontSize: 12 },
    late:    { background: 'rgba(239,68,68,0.15)',  color: '#fca5a5', border: '1px solid rgba(239,68,68,0.3)',  padding: '2px 10px', borderRadius: 99, fontSize: 12 },
    waived:  { background: 'rgba(100,116,139,0.15)',color: '#94a3b8', border: '1px solid rgba(100,116,139,0.3)',padding: '2px 10px', borderRadius: 99, fontSize: 12 },
  }
  return map[status] || map.pending
}
