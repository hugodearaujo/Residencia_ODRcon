import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Porta da API do painel (Spring Boot). O dev server repassa /api para ela,
// então cookies de sessão e CSRF ficam na mesma origem do front.
const portaApi = process.env.PAINEL_API_PORT ?? '8092'
const proxyApi = {
  '/api': { target: `http://localhost:${portaApi}`, changeOrigin: false },
}

// Porta do dev server: `npm run dev -- --port 5174`.
// VITE_CACHE_DIR deixa vários dev servers rodarem ao mesmo tempo sem disputar o cache.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  cacheDir: process.env.VITE_CACHE_DIR ?? 'node_modules/.vite',
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { strictPort: true, proxy: proxyApi },
  preview: { strictPort: true, proxy: proxyApi },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        // Bibliotecas em pedaços próprios: mudam pouco e ficam no cache entre publicações.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|cookie|set-cookie-parser)[\\/]/ },
            { name: 'bibliotecas', test: /node_modules[\\/]/ },
          ],
        },
      },
    },
  },
})
