import { useState, useRef, useEffect } from 'react'

/* A single draggable card. Double-click or the Edit button to rename. */
export default function Card({ card, listId, onEdit, onDelete, dnd }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(card.text)
  const inputRef = useRef(null)

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editing])

  function commit() {
    const v = value.trim() || 'Untitled card'
    setValue(v)
    onEdit(v)
    setEditing(false)
  }

  return (
    <div
      className={'card' + (dnd.isDragging(card.id) ? ' dragging' : '')}
      draggable={!editing}
      onDragStart={(e) => dnd.onDragStart(e, card.id, listId)}
      onDragEnd={dnd.onDragEnd}
      onDoubleClick={() => setEditing(true)}
    >
      {editing ? (
        <textarea
          ref={inputRef}
          className="card-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commit() }
            if (e.key === 'Escape') { setValue(card.text); setEditing(false) }
          }}
          rows={2}
        />
      ) : (
        <>
          <div className="card-text">{card.text}</div>
          <div className="card-actions">
            <button onClick={() => setEditing(true)}>Edit</button>
            <button className="del" onClick={onDelete}>Delete</button>
          </div>
        </>
      )}
    </div>
  )
}
