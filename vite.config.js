import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Server-only env vars the /api functions read. They are copied into
// process.env for the dev server; Vite only exposes VITE_* vars to the
// browser bundle, so these keys never reach the client.
const SERVER_ENV = ['GEMINI_API_KEY', 'GEMINI_MODEL', 'ANTHROPIC_API_KEY']

// Runs the functions in /api inside `vite dev`, so the AI summary works
// locally without `vercel dev`. On Vercel, /api/* is served natively.
function apiDevServer() {
  return {
    name: 'api-dev-server',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/summary', async (req, res) => {
        // mimic Vercel's helpers: parsed JSON body, res.status().json()
        let raw = ''
        for await (const chunk of req) raw += chunk
        try { req.body = raw ? JSON.parse(raw) : {} } catch { req.body = {} }
        res.status = (code) => { res.statusCode = code; return res }
        res.json = (obj) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)) }

        try {
          // ssrLoadModule picks up edits to the handler without a restart
          const { default: handler } = await server.ssrLoadModule('/api/summary.js')
          await handler(req, res)
        } catch (err) {
          console.error('[api-dev-server]', err)
          if (!res.headersSent) res.status(500).json({ error: 'Function crashed' })
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const k of SERVER_ENV) if (env[k] && !process.env[k]) process.env[k] = env[k]

  return { plugins: [react(), apiDevServer()] }
})
