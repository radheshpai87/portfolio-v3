import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Vercel sets VERCEL=1 at build time. Analytics only exists there, so skip it elsewhere (Docker).
    __ON_VERCEL__: JSON.stringify(Boolean(process.env.VERCEL)),
  },
})
