import { interfaceArt } from './tools/interfaceArt.ts'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig(({ mode }) => {
  const dev = mode === 'development'
  const track = (name: string, mark: string) => JSON.stringify(dev ? '/carols/' + name + '.mp3' : mark)
  return {
    envDir: false,
    publicDir: dev ? 'public' : false,
    define: {
      'import.meta.env.KINGDOM_FIRST': track('town', '__NORTH_SCORE_A__'),
      'import.meta.env.KINGDOM_SECOND': track('stars-instrumental', '__NORTH_SCORE_B__'),
    },
    base: './',
    resolve: {
      alias: {
        'winter/jsx-runtime': fileURLToPath(new URL('./src/local.ts', import.meta.url)),
        'winter/jsx-dev-runtime': fileURLToPath(new URL('./src/local-dev.ts', import.meta.url)),
      },
    },
    optimizeDeps: {
      exclude: ['winter/jsx-runtime', 'winter/jsx-dev-runtime'],
      include: ['react/jsx-runtime', 'react/jsx-dev-runtime'],
    },
    plugins: [
      react({ jsxImportSource: 'winter' }),
      tailwindcss(),
      {
        // Keep the JSX adapter in the same module graph as the language switch.
        // A prebundled copy would hold on to a second, independent locale.
        name: 'app-local-jsx',
        enforce: 'post',
        config(c) {
          const deps = c.optimizeDeps
          if (deps?.include) deps.include = deps.include.filter((id) => !id.startsWith('winter/'))
        },
      },
    ],
    build: {
      target: 'es2022',
      sourcemap: false,
      assetsInlineLimit(filePath) {
        return interfaceArt(filePath) || !/\.(webp|mp3)$/i.test(filePath)
      },
      cssCodeSplit: false,
      chunkSizeWarningLimit: 2800,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  }
})
