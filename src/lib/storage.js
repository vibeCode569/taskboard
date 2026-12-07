// ============================================================
// Persistence + seed data for TaskBoard
// Data is saved to localStorage so it survives reloads.
// ============================================================

import { ROLES } from './permissions.js'

const STORE_KEY = 'taskboard.react.v1'
const ROLE_KEY = 'taskboard.role'

export const uid = () => 'x' + Math.random().toString(36).slice(2, 9)
const card = (text) => ({ id: uid(), text })

const seedMembers = () => [
  { id: uid(), name: 'You',   role: 'owner' },
  { id: uid(), name: 'Aisha', role: 'member' },
  { id: uid(), name: 'Ravi',  role: 'viewer' },
]

export const seed = {
  title: 'My Project Board',
  role: 'owner', // default active role when nothing is saved under ROLE_KEY
  members: seedMembers(),
  lists: [
    { id: uid(), title: 'To Do',       cards: [card('Draft the project brief'), card('Collect reference material'), card('Set up repo')] },
    { id: uid(), title: 'In Progress', cards: [card('Design the landing page'), card('Wire up drag & drop')] },
    { id: uid(), title: 'Review',      cards: [card('QA the mobile layout')] },
    { id: uid(), title: 'Done',        cards: [card('Kickoff call'), card('Scope agreed')] },
  ],
}

export function loadBoard() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (raw) {
      const board = JSON.parse(raw)
      // boards saved before roles existed have no members yet
      if (!Array.isArray(board.members)) board.members = seedMembers()
      return board
    }
  } catch (_) { /* ignore corrupt data */ }
  return structuredClone(seed)
}

export function saveBoard(board) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(board))
  } catch (_) { /* storage may be blocked (private mode) */ }
}

// The active role lives under its own key so switching roles
// doesn't rewrite the board, and survives a board reset.
export function loadRole() {
  try {
    const r = localStorage.getItem(ROLE_KEY)
    if (ROLES.includes(r)) return r
  } catch (_) { /* storage may be blocked */ }
  return seed.role
}

export function saveRole(role) {
  try {
    localStorage.setItem(ROLE_KEY, role)
  } catch (_) { /* storage may be blocked (private mode) */ }
}

export { card }
