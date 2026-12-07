// ============================================================
// Vercel Serverless Function:  POST /api/summary
// ------------------------------------------------------------
// Receives the board JSON, asks Claude for a concise digest,
// and returns { summary }. The API key lives ONLY here, in a
// Vercel environment variable — it is never sent to the browser.
//
// Env var required on Vercel:  ANTHROPIC_API_KEY
// (Project → Settings → Environment Variables)
//
// If the key is missing, we return 200 with summary:null so the
// frontend falls back to its local summary instead of erroring.
// ============================================================

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  const { board } = req.body || {}

  if (!board || !Array.isArray(board.lists)) {
    res.status(400).json({ error: 'Invalid board payload' })
    return
  }

  // No key configured → let the client use its local fallback.
  if (!apiKey) {
    res.status(200).json({ summary: null })
    return
  }

  // Build a compact text representation of the board for the model.
  const boardText = board.lists
    .map((l) => `${l.title} (${l.cards.length}):\n` + l.cards.map((c) => `  - ${c.text}`).join('\n'))
    .join('\n\n')

  const prompt =
    `You are a project assistant. Summarize this Kanban board in 3-4 short sentences. ` +
    `Say what is in progress, what is piling up, and suggest one clear focus for the team. ` +
    `Be concrete and brief. Do not use markdown headings.\n\nBoard "${board.title}":\n\n${boardText}`

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-20241022',
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!r.ok) {
      const detail = await r.text()
      console.error('Anthropic API error', r.status, detail)
      // fall back on the client
      res.status(200).json({ summary: null })
      return
    }

    const data = await r.json()
    const summary = data?.content?.[0]?.text?.trim() || null
    res.status(200).json({ summary })
  } catch (err) {
    console.error('summary function error', err)
    res.status(200).json({ summary: null })
  }
}
