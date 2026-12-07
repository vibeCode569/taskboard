import { useState, useEffect, useRef } from 'react'
import List from './components/List.jsx'
import SummaryPanel from './components/SummaryPanel.jsx'
import { loadBoard, saveBoard, uid, card as makeCard } from './lib/storage.js'

export default function App() {
  const [board, setBoard] = useState(loadBoard)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [editingTitle, setEditingTitle] = useState(false)

  // persist on every change
  useEffect(() => { saveBoard(board) }, [board])

  // ---------- board / list / card actions ----------
  const actions = {
    renameBoard: (title) => setBoard((b) => ({ ...b, title: title.trim() || 'Untitled Board' })),
    addList: () =>
      setBoard((b) => ({ ...b, lists: [...b.lists, { id: uid(), title: 'New List', cards: [] }] })),
    renameList: (listId, title) =>
      setBoard((b) => ({ ...b, lists: b.lists.map((l) => (l.id === listId ? { ...l, title } : l)) })),
    deleteList: (listId) =>
      setBoard((b) => {
        const l = b.lists.find((x) => x.id === listId)
        if (l && l.cards.length && !confirm(`Delete "${l.title}" and its ${l.cards.length} card(s)?`)) return b
        return { ...b, lists: b.lists.filter((x) => x.id !== listId) }
      }),
    addCard: (listId) =>
      setBoard((b) => ({
        ...b,
        lists: b.lists.map((l) => (l.id === listId ? { ...l, cards: [...l.cards, makeCard('New card')] } : l)),
      })),
    editCard: (listId, cardId, text) =>
      setBoard((b) => ({
        ...b,
        lists: b.lists.map((l) =>
          l.id === listId ? { ...l, cards: l.cards.map((c) => (c.id === cardId ? { ...c, text } : c)) } : l
        ),
      })),
    deleteCard: (listId, cardId) =>
      setBoard((b) => ({
        ...b,
        lists: b.lists.map((l) => (l.id === listId ? { ...l, cards: l.cards.filter((c) => c.id !== cardId) } : l)),
      })),
  }

  // ---------- drag & drop ----------
  const dragInfo = useRef({ cardId: null, fromListId: null })
  const [draggingId, setDraggingId] = useState(null)
  const [overListId, setOverListId] = useState(null)

  const dnd = {
    isDragging: (id) => draggingId === id,
    overListId,
    onDragStart: (e, cardId, fromListId) => {
      dragInfo.current = { cardId, fromListId }
      setDraggingId(cardId)
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', cardId)
    },
    onDragEnd: () => { setDraggingId(null); setOverListId(null) },
    onDragOver: (e, listId) => {
      if (!dragInfo.current.cardId) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      if (overListId !== listId) setOverListId(listId)
    },
    onDrop: (e, toListId) => {
      e.preventDefault()
      const { cardId, fromListId } = dragInfo.current
      if (!cardId) return
      setOverListId(null)

      // find the card being moved
      let moving = null
      board.lists.forEach((l) => l.cards.forEach((c) => { if (c.id === cardId) moving = c }))
      if (!moving) return

      // compute drop index within target list by mouse Y vs card midpoints
      const container = e.currentTarget.querySelector('.cards')
      let insertIndex = board.lists.find((l) => l.id === toListId).cards.length
      if (container) {
        const cardEls = [...container.querySelectorAll('.card')]
        for (let i = 0; i < cardEls.length; i++) {
          const box = cardEls[i].getBoundingClientRect()
          if (e.clientY < box.top + box.height / 2) { insertIndex = i; break }
        }
      }

      setBoard((b) => {
        const lists = b.lists.map((l) => ({ ...l, cards: [...l.cards] }))
        const from = lists.find((l) => l.id === fromListId)
        const to = lists.find((l) => l.id === toListId)
        // remove from source
        const srcIdx = from.cards.findIndex((c) => c.id === cardId)
        if (srcIdx > -1) from.cards.splice(srcIdx, 1)
        // adjust index if moving within the same list and removing shifted it
        let idx = insertIndex
        if (from === to && srcIdx > -1 && srcIdx < insertIndex) idx = insertIndex - 1
        to.cards.splice(Math.max(0, Math.min(idx, to.cards.length)), 0, moving)
        return { ...b, lists }
      })
    },
  }

  return (
    <>
      <header>
        <div className="logo"><span className="mark">▦</span> TaskBoard</div>
        {editingTitle ? (
          <input
            className="board-title-input"
            autoFocus
            defaultValue={board.title}
            onBlur={(e) => { actions.renameBoard(e.target.value); setEditingTitle(false) }}
            onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur() }}
          />
        ) : (
          <span className="board-title" onDoubleClick={() => setEditingTitle(true)} title="Double-click to rename">
            {board.title}
          </span>
        )}
        <div className="spacer" />
        <button className="ai-btn" onClick={() => setSummaryOpen(true)}>✨ AI Summary</button>
      </header>

      <div className="board">
        {board.lists.map((list) => (
          <List key={list.id} list={list} dnd={dnd} actions={actions} />
        ))}
        <div className="add-list">
          <button className="add-list-btn" onClick={actions.addList}>+ Add another list</button>
        </div>
      </div>

      <SummaryPanel board={board} open={summaryOpen} onClose={() => setSummaryOpen(false)} />
      {summaryOpen && <div className="scrim" onClick={() => setSummaryOpen(false)} />}
    </>
  )
}
