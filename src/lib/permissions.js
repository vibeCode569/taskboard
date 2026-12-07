// ============================================================
// Role-based access control for TaskBoard
// ------------------------------------------------------------
// NOTE: client-side RBAC is for UX only. Anyone can open devtools,
// change 'taskboard.role' in localStorage or call the actions
// directly. Real enforcement needs the server/API to check the
// caller's role on every write, too.
// ============================================================

export const ROLES = ['owner', 'member', 'viewer']

export const ACTIONS = ['editCard', 'editList', 'editBoard', 'manageMembers', 'deleteBoard']

const MEMBER_DENIED = new Set(['manageMembers', 'deleteBoard'])

export function can(role, action) {
  if (!ACTIONS.includes(action)) return false
  if (role === 'owner') return true
  if (role === 'member') return !MEMBER_DENIED.has(action)
  return false // viewer, or anything unknown
}
