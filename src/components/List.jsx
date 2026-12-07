import { useState, useRef, useEffect } from 'react'
import Card from './Card.jsx'

/* A list column: editable title, its cards, add-card, delete-list. */
export default function List({ list, dnd, actions, role, can }) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [title, setTitle] = useState(list.title)
  const titleRef = useRef(null)
  const canEditList = can(role, 'editList')
  const canEditCards = can(role, 'editCard')

  useEffect(() => { if (editingTitle) titleRef.current?.focus() }, [editingTitle])

  function startEditTitle() {
    if (!canEditList) return
    setTitle(list.title)
    setEditingTitle(true)
  }

  function commitTitle() {
    const v = title.trim() || 'Untitled'
    setTitle(v)
    actions.renameList(list.id, v)
    setEditingTitle(false)
  }

  return (
    <div
      className={'list' + (dnd.overListId === list.id ? ' drag-over' : '')}
      onDragOver={(e) => dnd.onDragOver(e, list.id)}
      onDrop={(e) => dnd.onDrop(e, list.id)}
    >
      <div className="list-head">
        {editingTitle && canEditList ? (
          <input
            ref={titleRef}
            className="list-title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => { if (e.key === 'Enter') commitTitle() }}
          />
        ) : (
          <span className={'list-title' + (canEditList ? '' : ' readonly')} onDoubleClick={startEditTitle}>
            {list.title}
          </span>
        )}
        <span className="count">{list.cards.length}</span>
        {canEditList && (
          <button className="list-del" title="Delete list" onClick={() => actions.deleteList(list.id)}>✕</button>
        )}
      </div>

      <div className="cards">
        {list.cards.map((c) => (
          <Card
            key={c.id}
            card={c}
            listId={list.id}
            dnd={dnd}
            role={role}
            can={can}
            onEdit={(text) => actions.editCard(list.id, c.id, text)}
            onDelete={() => actions.deleteCard(list.id, c.id)}
          />
        ))}
      </div>

      {canEditCards && (
        <button className="add-card" onClick={() => actions.addCard(list.id)}>+ Add a card</button>
      )}
    </div>
  )
}
