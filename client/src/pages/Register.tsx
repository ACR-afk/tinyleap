import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiFetch } from '../lib/api'
import { saveAuth } from '../lib/auth'

const S = {
  wrap: { maxWidth: 600, margin: '40px auto', padding: 24, background: '#fff', border: '1px solid #ddd', borderRadius: 8 },
  section: { marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid #eee' },
  sectionTitle: { fontSize: 15, fontWeight: 600, marginBottom: 14, color: '#111' },
  row: { display: 'flex', gap: 12, marginBottom: 12 },
  field: { flex: 1, display: 'flex', flexDirection: 'column' as const, gap: 4 },
  label: { fontSize: 12, color: '#555' },
  input: { padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14 },
  select: { padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14 },
  btn: { padding: '8px 14px', border: '1px solid #ddd', borderRadius: 6, cursor: 'pointer', fontSize: 13, background: '#fff' },
  btnPrimary: { padding: '10px 20px', background: '#111', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  btnDanger: { padding: '6px 12px', background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5', borderRadius: 6, cursor: 'pointer', fontSize: 12 },
  error: { color: 'red', fontSize: 13, marginTop: 8 },
  tag: { fontSize: 11, padding: '2px 8px', borderRadius: 99, background: '#f0f0f0', color: '#555' },
}

interface Contact { name: string; relationship: string; phone: string }

export default function Register() {
  const { token } = useParams()
  const navigate = useNavigate()

  const [inviteEmail, setInviteEmail] = useState('')
  const [tokenError, setTokenError] = useState('')

  // Parent account
  const [parentName, setParentName] = useState('')
  const [password, setPassword] = useState('')

  // Child basic
  const [childName, setChildName] = useState('')
  const [nickname, setNickname] = useState('')
  const [dob, setDob] = useState('')
  const [gender, setGender] = useState('')
  const [startDate, setStartDate] = useState('')

  // Health
  const [allergies, setAllergies] = useState('')
  const [medicalConditions, setMedicalConditions] = useState('')
  const [medications, setMedications] = useState('')
  const [pediatricianName, setPediatricianName] = useState('')
  const [pediatricianPhone, setPediatricianPhone] = useState('')
  const [immunizationStatus, setImmunizationStatus] = useState('up_to_date')

  // Consents
  const [photoConsent, setPhotoConsent] = useState(true)
  const [medicalConsent, setMedicalConsent] = useState(true)

  // Emergency contacts
  const [emergencyContacts, setEmergencyContacts] = useState<Contact[]>([{ name: '', relationship: '', phone: '' }])

  // Authorized pickups
  const [pickups, setPickups] = useState<Contact[]>([{ name: '', relationship: '', phone: '' }])

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)

  useEffect(() => {
    apiFetch(`/invites/${token}`)
      .then(data => setInviteEmail(data.email))
      .catch(e => setTokenError(e.message))
  }, [token])

  function updateContact(list: Contact[], setList: Function, index: number, field: keyof Contact, value: string) {
    const updated = [...list]
    updated[index] = { ...updated[index], [field]: value }
    setList(updated)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await apiFetch('/enrollment/register', {
        method: 'POST',
        body: JSON.stringify({
          token,
          parent_name: parentName, password,
          child_name: childName, child_nickname: nickname, dob, gender, start_date: startDate,
          allergies, medical_conditions: medicalConditions, medications,
          pediatrician_name: pediatricianName, pediatrician_phone: pediatricianPhone,
          immunization_status: immunizationStatus,
          photo_consent: photoConsent, medical_treatment_consent: medicalConsent,
          emergency_contacts: emergencyContacts.filter(c => c.name),
          authorized_pickups: pickups.filter(p => p.name),
        }),
      })
      saveAuth(data.token, data.user)
      navigate('/parent')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  if (tokenError) return (
    <div style={{ maxWidth: 400, margin: '80px auto', padding: 24, textAlign: 'center' }}>
      <h2 style={{ marginBottom: 8 }}>Invalid invite link</h2>
      <p style={{ color: '#666' }}>{tokenError}</p>
    </div>
  )

  if (!inviteEmail) return <p style={{ textAlign: 'center', marginTop: 80, color: '#666' }}>Verifying invite...</p>

  return (
    <div style={S.wrap}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>TinyLeap — Enroll your child</h1>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 24 }}>Invited as: <strong>{inviteEmail}</strong></p>

      {/* Step indicator */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 28 }}>
        {['Your account', 'Child info', 'Health', 'Contacts', 'Consents'].map((s, i) => (
          <div key={s} onClick={() => setStep(i + 1)}
            style={{ flex: 1, padding: '6px 4px', textAlign: 'center', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontWeight: step === i + 1 ? 600 : 400,
              background: step === i + 1 ? '#111' : '#f0f0f0', color: step === i + 1 ? '#fff' : '#666' }}>
            {s}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit}>

        {/* Step 1 — Parent account */}
        {step === 1 && (
          <div style={S.section}>
            <p style={S.sectionTitle}>Your account</p>
            <div style={S.row}>
              <div style={S.field}>
                <label style={S.label}>Your full name</label>
                <input style={S.input} value={parentName} onChange={e => setParentName(e.target.value)} placeholder="Jamie Morgan" />
              </div>
            </div>
            <div style={S.row}>
              <div style={S.field}>
                <label style={S.label}>Email (from invite)</label>
                <input style={{ ...S.input, background: '#f5f5f5' }} value={inviteEmail} readOnly />
              </div>
              <div style={S.field}>
                <label style={S.label}>Choose a password</label>
                <input style={S.input} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
              </div>
            </div>
          </div>
        )}

        {/* Step 2 — Child basic info */}
        {step === 2 && (
          <div style={S.section}>
            <p style={S.sectionTitle}>Child information</p>
            <div style={S.row}>
              <div style={S.field}>
                <label style={S.label}>Child's full name *</label>
                <input style={S.input} value={childName} onChange={e => setChildName(e.target.value)} placeholder="Lila Morgan" />
              </div>
              <div style={S.field}>
                <label style={S.label}>Preferred nickname</label>
                <input style={S.input} value={nickname} onChange={e => setNickname(e.target.value)} placeholder="Lily" />
              </div>
            </div>
            <div style={S.row}>
              <div style={S.field}>
                <label style={S.label}>Date of birth *</label>
                <input style={S.input} type="date" value={dob} onChange={e => setDob(e.target.value)} />
              </div>
              <div style={S.field}>
                <label style={S.label}>Gender</label>
                <select style={S.select} value={gender} onChange={e => setGender(e.target.value)}>
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div style={S.field}>
                <label style={S.label}>Start date</label>
                <input style={S.input} type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* Step 3 — Health */}
        {step === 3 && (
          <div style={S.section}>
            <p style={S.sectionTitle}>Health information</p>
            <div style={{ marginBottom: 12 }}>
              <label style={S.label}>Allergies (food, medication, environmental)</label>
              <textarea style={{ ...S.input, width: '100%', minHeight: 70, resize: 'vertical' }}
                value={allergies} onChange={e => setAllergies(e.target.value)}
                placeholder="e.g. Peanuts (severe), Penicillin, Pollen" />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={S.label}>Medical conditions / known issues</label>
              <textarea style={{ ...S.input, width: '100%', minHeight: 70, resize: 'vertical' }}
                value={medicalConditions} onChange={e => setMedicalConditions(e.target.value)}
                placeholder="e.g. Asthma, Epilepsy, Hearing impairment" />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={S.label}>Current medications</label>
              <textarea style={{ ...S.input, width: '100%', minHeight: 60, resize: 'vertical' }}
                value={medications} onChange={e => setMedications(e.target.value)}
                placeholder="e.g. Ventolin inhaler as needed" />
            </div>
            <div style={S.row}>
              <div style={S.field}>
                <label style={S.label}>Pediatrician name</label>
                <input style={S.input} value={pediatricianName} onChange={e => setPediatricianName(e.target.value)} placeholder="Dr. Smith" />
              </div>
              <div style={S.field}>
                <label style={S.label}>Pediatrician phone</label>
                <input style={S.input} value={pediatricianPhone} onChange={e => setPediatricianPhone(e.target.value)} placeholder="555-0100" />
              </div>
            </div>
            <div style={S.field}>
              <label style={S.label}>Immunization status</label>
              <select style={S.select} value={immunizationStatus} onChange={e => setImmunizationStatus(e.target.value)}>
                <option value="up_to_date">Up to date</option>
                <option value="partial">Partial / in progress</option>
                <option value="exempt">Medical exemption</option>
              </select>
            </div>
          </div>
        )}

        {/* Step 4 — Emergency contacts + authorized pickups */}
        {step === 4 && (
          <div style={S.section}>
            <p style={S.sectionTitle}>Emergency contacts</p>
            {emergencyContacts.map((ec, i) => (
              <div key={i} style={{ ...S.row, alignItems: 'flex-end', marginBottom: 10 }}>
                <div style={S.field}>
                  {i === 0 && <label style={S.label}>Name</label>}
                  <input style={S.input} value={ec.name} onChange={e => updateContact(emergencyContacts, setEmergencyContacts, i, 'name', e.target.value)} placeholder="Full name" />
                </div>
                <div style={S.field}>
                  {i === 0 && <label style={S.label}>Relationship</label>}
                  <input style={S.input} value={ec.relationship} onChange={e => updateContact(emergencyContacts, setEmergencyContacts, i, 'relationship', e.target.value)} placeholder="e.g. Grandmother" />
                </div>
                <div style={S.field}>
                  {i === 0 && <label style={S.label}>Phone</label>}
                  <input style={S.input} value={ec.phone} onChange={e => updateContact(emergencyContacts, setEmergencyContacts, i, 'phone', e.target.value)} placeholder="555-0101" />
                </div>
                {i > 0 && <button type="button" style={S.btnDanger} onClick={() => setEmergencyContacts(emergencyContacts.filter((_, j) => j !== i))}>Remove</button>}
              </div>
            ))}
            <button type="button" style={S.btn} onClick={() => setEmergencyContacts([...emergencyContacts, { name: '', relationship: '', phone: '' }])}>+ Add contact</button>

            <p style={{ ...S.sectionTitle, marginTop: 24 }}>Authorized pickup persons</p>
            <p style={{ fontSize: 12, color: '#888', marginBottom: 12 }}>People other than parents who are allowed to pick up your child</p>
            {pickups.map((p, i) => (
              <div key={i} style={{ ...S.row, alignItems: 'flex-end', marginBottom: 10 }}>
                <div style={S.field}>
                  {i === 0 && <label style={S.label}>Name</label>}
                  <input style={S.input} value={p.name} onChange={e => updateContact(pickups, setPickups, i, 'name', e.target.value)} placeholder="Full name" />
                </div>
                <div style={S.field}>
                  {i === 0 && <label style={S.label}>Relationship</label>}
                  <input style={S.input} value={p.relationship} onChange={e => updateContact(pickups, setPickups, i, 'relationship', e.target.value)} placeholder="e.g. Uncle" />
                </div>
                <div style={S.field}>
                  {i === 0 && <label style={S.label}>Phone</label>}
                  <input style={S.input} value={p.phone} onChange={e => updateContact(pickups, setPickups, i, 'phone', e.target.value)} placeholder="555-0102" />
                </div>
                {i > 0 && <button type="button" style={S.btnDanger} onClick={() => setPickups(pickups.filter((_, j) => j !== i))}>Remove</button>}
              </div>
            ))}
            <button type="button" style={S.btn} onClick={() => setPickups([...pickups, { name: '', relationship: '', phone: '' }])}>+ Add person</button>
          </div>
        )}

        {/* Step 5 — Consents */}
        {step === 5 && (
          <div style={S.section}>
            <p style={S.sectionTitle}>Consents</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer' }}>
                <input type="checkbox" checked={photoConsent} onChange={e => setPhotoConsent(e.target.checked)} style={{ marginTop: 2 }} />
                <div>
                  <p style={{ fontSize: 14, fontWeight: 500 }}>Photo consent</p>
                  <p style={{ fontSize: 12, color: '#666' }}>I consent to photos of my child being taken and shared within the TinyLeap classroom app visible only to teachers and linked parents.</p>
                </div>
              </label>
              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer' }}>
                <input type="checkbox" checked={medicalConsent} onChange={e => setMedicalConsent(e.target.checked)} style={{ marginTop: 2 }} />
                <div>
                  <p style={{ fontSize: 14, fontWeight: 500 }}>Medical treatment consent</p>
                  <p style={{ fontSize: 12, color: '#666' }}>I consent to emergency medical treatment being administered to my child if I cannot be reached in time.</p>
                </div>
              </label>
            </div>
            {error && <p style={S.error}>{error}</p>}
          </div>
        )}

        {/* Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
          {step > 1
            ? <button type="button" style={S.btn} onClick={() => setStep(step - 1)}>← Back</button>
            : <div />}
          {step < 5
            ? <button type="button" style={S.btnPrimary} onClick={() => setStep(step + 1)}>Next →</button>
            : <button type="submit" style={S.btnPrimary} disabled={loading}>{loading ? 'Submitting...' : 'Submit enrollment'}</button>}
        </div>
      </form>
    </div>
  )
}
