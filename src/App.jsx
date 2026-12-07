import { useState, useEffect, useRef } from 'react'
import List from './components/List.jsx'
import SummaryPanel from './components/SummaryPanel.jsx'
import MembersModal from './components/MembersModal.jsx'
import { loadBoard, saveBoard, loadRole, saveRole, uid, card as makeCard } from './lib/storage.js'
import { can, ROLES } from './lib/permissions.js'

const DENIED = "You don't have permission for that"

export default function App() {
  const [board, setBoard] = useState(loadBoard)
  const [currentRole, setCurrentRole] = useState(loadRole)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [membersOpen, setMembersOpen] = useState(false)
  const [editingTitle, setEditingTitle] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  // persist on every change
  useEffect(() => { saveBoard(board) }, [board])
  useEffect(() => { saveRole(currentRole) }, [currentRole])
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  function notify(msg) {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }

  // Every mutating action calls this first. Hiding buttons is not enough:
  // a handler can still fire (stale UI, role switched mid-edit, devtools).
  function allowed(action) {
    if (can(currentRole, action)) return true
    notify(DENIED)
    return false
  }

  const ownerCount = (members) => members.filter((m) => m.role === 'owner').length

  // ---------- board / list / card actions ----------
  const actions = {
    renameBoard: (title) => {
      if (!allowed('editBoard')) return
      setBoard((b) => ({ ...b, title: title.trim() || 'Untitled Board' }))
    },
    deleteBoard: () => {
      if (!allowed('deleteBoard')) return
      if (!confirm(`Delete "${board.title}" and everything on it? This can't be undone.`)) return
      // single-board app: "delete" leaves an empty board, keeping the members
      setBoard((b) => ({ ...b, title: 'Untitled Board', lists: [] }))
    },
    addList: () => {
      if (!allowed('editList')) return
      setBoard((b) => ({ ...b, lists: [...b.lists, { id: uid(), title: 'New List', cards: [] }] }))
    },
    renameList: (listId, title) => {
      if (!allowed('editList')) return
      setBoard((b) => ({ ...b, lists: b.lists.map((l) => (l.id === listId ? { ...l, title } : l)) }))
    },
    deleteList: (listId) => {
      if (!allowed('editList')) return
      setBoard((b) => {
        const l = b.lists.find((x) => x.id === listId)
        if (l && l.cards.length && !confirm(`Delete "${l.title}" and its ${l.cards.length} card(s)?`)) return b
        return { ...b, lists: b.lists.filter((x) => x.id !== listId) }
      })
    },
    addCard: (listId) => {
      if (!allowed('editCard')) return
      setBoard((b) => ({
        ...b,
        lists: b.lists.map((l) => (l.id === listId ? { ...l, cards: [...l.cards, makeCard('New card')] } : l)),
      }))
    },
    editCard: (listId, cardId, text) => {
      if (!allowed('editCard')) return
      setBoard((b) => ({
        ...b,
        lists: b.lists.map((l) =>
          l.id === listId ? { ...l, cards: l.cards.map((c) => (c.id === cardId ? { ...c, text } : c)) } : l
        ),
      }))
    },
    deleteCard: (listId, cardId) => {
      if (!allowed('editCard')) return
      setBoard((b) => ({
        ...b,
        lists: b.lists.map((l) => (l.id === listId ? { ...l, cards: l.cards.filter((c) => c.id !== cardId) } : l)),
      }))
    },
  }

  // ---------- member management (owner only) ----------
  const memberActions = {
    addMember: (name, role) => {
      if (!allowed('manageMembers')) return
      if (!name.trim() || !ROLES.includes(role)) return
      setBoard((b) => ({ ...b, members: [...b.members, { id: uid(), name: name.trim(), role }] }))
    },
    removeMember: (memberId) => {
      if (!allowed('manageMembers')) return
      const m = board.members.find((x) => x.id === memberId)
      if (!m) return
      if (m.role === 'owner' && ownerCount(board.members) <= 1) { notify('A board needs at least one owner'); return }
      setBoard((b) => ({ ...b, members: b.members.filter((x) => x.id !== memberId) }))
    },
    setMemberRole: (memberId, role) => {
      if (!allowed('manageMembers')) return
      if (!ROLES.includes(role)) return
      const m = board.members.find((x) => x.id === memberId)
      if (!m || m.role === role) return
      if (m.role === 'owner' && ownerCount(board.members) <= 1) { notify('A board needs at least one owner'); return }
      setBoard((b) => ({ ...b, members: b.members.map((x) => (x.id === memberId ? { ...x, role } : x)) }))
    },
  }

  // ---------- drag & drop ----------
  const dragInfo = useRef({ cardId: null, fromListId: null })
  const [draggingId, setDraggingId] = useState(null)
  const [overListId, setOverListId] = useState(null)

  const dnd = {
    isDragging: (id) => draggingId === id,
    overListId,
    onDragStart: (e, cardId, fromListId) => {
      if (!allowed('editCard')) { e.preventDefault(); return }
      dragInfo.current = { cardId, fromListId }
      setDraggingId(cardId)
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', cardId)
    },
    onDragEnd: () => {
      dragInfo.current = { cardId: null, fromListId: null }
      setDraggingId(null)
      setOverListId(null)
    },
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
      if (!allowed('editCard')) return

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

  const canEditBoard = can(currentRole, 'editBoard')
  const canEditList = can(currentRole, 'editList')
  const canManageMembers = can(currentRole, 'manageMembers')
  const canDeleteBoard = can(currentRole, 'deleteBoard')

  return (
    <>
      <header>
        <div className="logo"><span className="mark">▦</span> TaskBoard</div>
        {editingTitle && canEditBoard ? (
          <input
            className="board-title-input"
            autoFocus
            defaultValue={board.title}
            onBlur={(e) => { actions.renameBoard(e.target.value); setEditingTitle(false) }}
            onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur() }}
          />
        ) : canEditBoard ? (
          <span className="board-title" onDoubleClick={() => setEditingTitle(true)} title="Double-click to rename">
            {board.title}
          </span>
        ) : (
          <span className="board-title readonly">{board.title}</span>
        )}
        {canDeleteBoard && (
          <button className="icon-btn danger" onClick={actions.deleteBoard} title="Delete board" aria-label="Delete board">🗑</button>
        )}
        {currentRole === 'viewer' && <span className="view-only">👁 View-only</span>}

        <div className="spacer" />

        <div className="role-switch" role="group" aria-label="Demo: act as role">
          <span className="role-switch-label">Acting as</span>
          {ROLES.map((r) => (
            <button
              key={r}
              className={'role-pill' + (currentRole === r ? ' active' : '')}
              aria-pressed={currentRole === r}
              onClick={() => setCurrentRole(r)}
            >
              {r[0].toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>
        {canManageMembers && (
          <button className="members-btn" onClick={() => setMembersOpen(true)}>
            👥 Members <span className="count">{board.members.length}</span>
          </button>
        )}
        <button className="ai-btn" onClick={() => setSummaryOpen(true)}>✨ AI Summary</button>
      </header>

      <div className="board">
        {board.lists.map((list) => (
          <List key={list.id} list={list} dnd={dnd} actions={actions} role={currentRole} can={can} />
        ))}
        {canEditList && (
          <div className="add-list">
            <button className="add-list-btn" onClick={actions.addList}>+ Add another list</button>
          </div>
        )}
        {board.lists.length === 0 && !canEditList && <p className="board-empty">This board has no lists yet.</p>}
      </div>

      <SummaryPanel board={board} open={summaryOpen} onClose={() => setSummaryOpen(false)} />
      {summaryOpen && <div className="scrim" onClick={() => setSummaryOpen(false)} />}

      {membersOpen && canManageMembers && (
        <MembersModal members={board.members} actions={memberActions} onClose={() => setMembersOpen(false)} />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  )
}
