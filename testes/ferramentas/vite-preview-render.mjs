// Serve o build de produção do front (frontend-vue/dist) na porta 5173 e
// manda /api para o Java publicado no Render, como o vercel.json faz no site.
// Serve para testar o front com os dados reais sem ligar Java e Python na
// máquina. Os testes de testes/navegador usam http://localhost:5173.
//
// Como usar (na pasta frontend-vue):
//   $env:VITE_USE_MOCK='false'; $env:VITE_API_URL='/api'; npm run build
//   npx vite preview --config ../testes/ferramentas/vite-preview-render.mjs
//
// Atenção: o banco é o da apresentação. Testes que gravam (edicao-cliente.mjs,
// usuarios.mjs, importar de verdade) gravam no Neon de produção.
import { fileURLToPath } from 'node:url'

const SITE = 'https://cti-insights-gamma.vercel.app'

export default {
  root: fileURLToPath(new URL('../../frontend-vue/', import.meta.url)),
  preview: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'https://cti-insights-api-e2e2.onrender.com',
        changeOrigin: true,
        secure: true,
        // O Java só aceita pedidos vindos do site publicado (CORS e CSRF)
        headers: { origin: SITE, referer: `${SITE}/` }
      }
    }
  }
}
