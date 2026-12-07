// ============================================================
// AI summary client + local fallback
// ------------------------------------------------------------
// getSummary() calls our Vercel serverless function at /api/summary.
// If that fails (no API key configured, offline, etc.) we fall back
// to a local heuristic summary so the feature never hard-breaks.
// ============================================================

export async function getSummary(board) {
  try {
    const res = await fetch('/api/summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ board }),
    })
    if (!res.ok) throw new Error('api ' + res.status)
    const data = await res.json()
    if (data.summary) return { text: data.summary, source: 'ai', provider: data.provider }
    // graceful fallback — the function tells us why (no-key / api-error / empty)
    return { text: localSummary(board), source: 'local', reason: data.reason || 'api-error' }
  } catch (_) {
    // graceful fallback — endpoint not running / offline
    return { text: localSummary(board), source: 'local', reason: 'unreachable' }
  }
}

// A deterministic, rules-based digest used when the AI endpoint
// is unavailable. Still genuinely useful.
export function localSummary(board) {
  const lists = board.lists || []
  const total = lists.reduce((n, l) => n + l.cards.length, 0)
  if (total === 0) return 'The board is empty — add some cards to get a summary.'

  const byList = lists.map((l) => `${l.title}: ${l.cards.length}`).join(' · ')

  // crude "done" detection
  const doneList = lists.find((l) => /done|complete|shipped/i.test(l.title))
  const progressList = lists.find((l) => /progress|doing|wip/i.test(l.title))
  const todoList = lists.find((l) => /to ?do|backlog|new/i.test(l.title))

  const parts = []
  parts.push(`There are ${total} cards across ${lists.length} lists (${byList}).`)
  if (progressList && progressList.cards.length)
    parts.push(`In progress right now: ${progressList.cards.map((c) => c.text).slice(0, 3).join(', ')}.`)
  if (todoList && todoList.cards.length > 4)
    parts.push(`"${todoList.title}" is getting heavy (${todoList.cards.length} cards) — consider prioritising.`)
  if (doneList)
    parts.push(`${doneList.cards.length} items are completed.`)
  parts.push('Focus suggestion: finish in-progress work before pulling new cards.')
  return parts.join(' ')
}
