import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { ONYX_RPC } from './network'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxy = {
    '/api/rpc': {
      target: env.ONYX_RPC_URL || ONYX_RPC,
      changeOrigin: true,
      rewrite: () => '/',
    },
  }

  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [react(), tailwindcss()],
    server: { proxy, fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] } },
    preview: { proxy },
    build: { rollupOptions: { output: { manualChunks: { markdown: ['react-markdown', 'remark-gfm'] } } } },
  }
})
