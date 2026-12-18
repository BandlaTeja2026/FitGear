import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return { plugins: [react()], server: { port: 3000, ...(env.VITE_API_URL ? { proxy: { '/api': { target: env.VITE_API_URL, changeOrigin: true } } } : {}) } }
})
