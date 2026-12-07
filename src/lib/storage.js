// ============================================================
// Persistence + seed data for TaskBoard
// Data is saved to localStorage so it survives reloads.
// ============================================================

const STORE_KEY = 'taskboard.react.v1'

export const uid = () => 'x' + Math.random().toString(36).slice(2, 9)
const card = (text) => ({ id: uid(), text })

export const seed = {
  title: 'My Project Board',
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
    if (raw) return JSON.parse(raw)
  } catch (_) { /* ignore corrupt data */ }
  return structuredClone(seed)
}

export function saveBoard(board) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(board))
  } catch (_) { /* storage may be blocked (private mode) */ }
}

export { card }
