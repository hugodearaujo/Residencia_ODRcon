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

// Versão do <meta name="versao"> do index.html (scripts/subir.sh passa VITE_VERSAO no build).
// Vazia no dev server: a tela mostra "desenvolvimento" e o Vite não avisa de variável ausente.
process.env.VITE_VERSAO ??= ''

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
      treeshake: {
        // As visualizações não fazem nada ao serem importadas (o viz.css o Vite trata à parte).
        // Sem isto, quem importa uma peça do índice (@/components/viz) carrega todas: as páginas
        // com gráficos baixavam a fachada só por causa da Dica.
        moduleSideEffects: (id) => !/[\\/]src[\\/]components[\\/]viz[\\/][^\\/]+\.tsx?$/.test(id),
      },
      output: {
        // React em pedaço próprio: muda pouco e fica no cache entre publicações.
        // As outras bibliotecas que a partida já baixa (cn, TanStack Query, a dica do Radix com o
        // floating-ui, o toast) ficam juntas em `libs-iniciais`, também estável no cache; antes
        // iam num pedaço com nome de módulo do app (formato.ts), que mudava a cada publicação.
        // O `$initial` só pega o que a entrada importa de forma estática: o resto das bibliotecas
        // (menus, diálogos, abas) continua indo com quem usa, e a primeira tela não baixa o que
        // só as outras páginas usam.
        // Ícones: os da moldura e do login num pedaço da partida; os das páginas num pedaço só
        // (~4 KiB com gzip), em vez de um pedacinho por ícone, que em HTTP/1.1 enfileirava.
        // O React tem a prioridade maior para os outros grupos não levarem módulos dele.
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|scheduler|react-router|cookie|set-cookie-parser)[\\/]/,
              priority: 3,
            },
            {
              name: 'libs-iniciais',
              test: /node_modules[\\/](cn|radix-ui|@radix-ui|@floating-ui|@tanstack|class-variance-authority|clsx|aria-hidden|react-remove-scroll[^\\/]*|use-sidecar|use-callback-ref|react-style-singleton|get-nonce|detect-node-es|tslib)[\\/]/,
              tags: ['$initial'],
              priority: 2,
            },
            { name: 'icones-iniciais', test: /node_modules[\\/]lucide-react[\\/]/, tags: ['$initial'], priority: 2 },
            { name: 'icones', test: /node_modules[\\/]lucide-react[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
})
