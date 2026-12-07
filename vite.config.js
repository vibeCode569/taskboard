import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// During `vite dev`, proxy /api to a local serverless runner if you use `vercel dev`.
// On Vercel itself, /api/* is served by the functions in the /api folder automatically.
export default defineConfig({
  plugins: [react()],
})
