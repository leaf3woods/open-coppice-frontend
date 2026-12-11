import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = new URL(
    env.OPEN_COPPICE_API_TARGET ?? 'https://localhost:7247',
  )
  const localhost = ['localhost', '127.0.0.1', '[::1]'].includes(
    target.hostname,
  )
  const proxy = {
    '/api/': { target: target.origin, changeOrigin: true, secure: !localhost },
  }

  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
    preview: { proxy },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      clearMocks: true,
      restoreMocks: true,
      unstubGlobals: true,
    },
  }
})
