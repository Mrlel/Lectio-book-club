/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/**
 * En développement, la SPA et l'API partagent la même origine grâce au proxy :
 * les cookies de session et XSRF-TOKEN de Sanctum fonctionnent sans CORS.
 * L'en-tête Host d'origine est conservé (changeOrigin: false) pour que les
 * URL signées générées par Laravel (vérification d'e-mail) restent valides.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const api = env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000'
  const proxy = { target: api, changeOrigin: false }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': proxy,
        '/sanctum': proxy,
        '/storage': proxy,
        '/docs': proxy,
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      restoreMocks: true,
    },
  }
})
