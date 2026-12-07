// ============================================================
// Serverless Function:  POST /api/summary
// ------------------------------------------------------------
// Receives the board JSON, asks an LLM for a concise digest,
// and returns { summary, provider }. API keys live ONLY here, in
// server-side environment variables — never sent to the browser.
//
// Env vars (Vercel: Project → Settings → Environment Variables,
// local: the .env file — `npm run dev` serves this function too):
//   GEMINI_API_KEY     — Google AI Studio key (preferred provider)
//   GEMINI_MODEL       — optional, defaults to DEFAULT_GEMINI_MODEL
//   ANTHROPIC_API_KEY  — optional alternative if no Gemini key is set
//
// On any failure we return 200 with summary:null and a `reason`,
// so the frontend falls back to its local summary instead of erroring.
// ============================================================

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'
const ANTHROPIC_MODEL = 'claude-haiku-5-5'
const MAX_BOARD_CHARS = 12000 // keep prompts (and cost) bounded

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const { board } = req.body || {}
  if (!board || !Array.isArray(board.lists)) {
    res.status(400).json({ error: 'Invalid board payload' })
    return
  }

  const geminiKey = process.env.GEMINI_API_KEY
  const anthropicKey = process.env.ANTHROPIC_API_KEY

  // No key configured → let the client use its local fallback.
  if (!geminiKey && !anthropicKey) {
    res.status(200).json({ summary: null, reason: 'no-key' })
    return
  }

  const prompt = buildPrompt(board)

  try {
    const result = geminiKey
      ? { provider: 'gemini', summary: await callGemini(geminiKey, prompt) }
      : { provider: 'anthropic', summary: await callAnthropic(anthropicKey, prompt) }

    if (!result.summary) {
      res.status(200).json({ summary: null, reason: 'empty', provider: result.provider })
      return
    }
    res.status(200).json(result)
  } catch (err) {
    console.error('[api/summary]', err.message)
    res.status(200).json({ summary: null, reason: 'api-error' })
  }
}

// Build a compact text representation of the board for the model.
function buildPrompt(board) {
  const boardText = board.lists
    .map((l) => {
      const cards = Array.isArray(l.cards) ? l.cards : []
      return `${l.title} (${cards.length}):\n` + cards.map((c) => `  - ${c.text}`).join('\n')
    })
    .join('\n\n')
    .slice(0, MAX_BOARD_CHARS)

  return (
    `You are a project assistant. Summarize this Kanban board in 3-4 short sentences. ` +
    `Say what is in progress, what is piling up, and suggest one clear focus for the team. ` +
    `Be concrete and brief. Plain text only — no markdown.\n\n` +
    `Board "${String(board.title || 'Untitled').slice(0, 200)}":\n\n${boardText}`
  )
}

// ---------- Google Gemini ----------
async function callGemini(apiKey, prompt) {
  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`

  const r = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      // generous cap: on thinking models, reasoning tokens count toward this too
      generationConfig: { maxOutputTokens: 1024 },
    }),
  })

  if (!r.ok) throw new Error(`Gemini API ${r.status} (model ${model}): ${(await r.text()).slice(0, 500)}`)

  const data = await r.json()
  const parts = data?.candidates?.[0]?.content?.parts || []
  const text = parts.filter((p) => p.text && !p.thought).map((p) => p.text).join('').trim()
  if (!text) console.warn('[api/summary] Gemini returned no text; finishReason =', data?.candidates?.[0]?.finishReason)
  return text || null
}

// ---------- Anthropic Claude (used only when no Gemini key is set) ----------
async function callAnthropic(apiKey, prompt) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!r.ok) throw new Error(`Anthropic API ${r.status}: ${(await r.text()).slice(0, 500)}`)

  const data = await r.json()
  return data?.content?.find((b) => b.type === 'text')?.text?.trim() || null
}
