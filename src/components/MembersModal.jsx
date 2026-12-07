import { useState } from 'react'
import { ROLES } from '../lib/permissions.js'

const label = (r) => r[0].toUpperCase() + r.slice(1)

/* Owner-only dialog: add / remove members and change their role. */
export default function MembersModal({ members, actions, onClose }) {
  const [name, setName] = useState('')
  const [role, setRole] = useState('member')

  function submit(e) {
    e.preventDefault()
    if (!name.trim()) return
    actions.addMember(name, role)
    setName('')
    setRole('member')
  }

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="members-title"
           onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
        <div className="modal-head">
          <h3 id="members-title">Members</h3>
          <button className="summary-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <ul className="member-list">
          {members.map((m) => (
            <li key={m.id} className="member-row">
              <span className="member-avatar">{m.name[0]?.toUpperCase()}</span>
              <span className="member-name">{m.name}</span>
              <select
                className="member-role"
                value={m.role}
                onChange={(e) => actions.setMemberRole(m.id, e.target.value)}
                aria-label={`Role for ${m.name}`}
              >
                {ROLES.map((r) => <option key={r} value={r}>{label(r)}</option>)}
              </select>
              <button className="member-remove" onClick={() => actions.removeMember(m.id)}
                      title={`Remove ${m.name}`} aria-label={`Remove ${m.name}`}>✕</button>
            </li>
          ))}
          {members.length === 0 && <li className="member-empty">No members yet.</li>}
        </ul>

        <form className="member-add" onSubmit={submit}>
          <input
            autoFocus
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="New member name"
          />
          <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="New member role">
            {ROLES.map((r) => <option key={r} value={r}>{label(r)}</option>)}
          </select>
          <button type="submit" disabled={!name.trim()}>Add</button>
        </form>
      </div>
    </>
  )
}
