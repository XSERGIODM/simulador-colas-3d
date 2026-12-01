import { defineConfig } from 'vitest/config'
import { viteSingleFile } from 'vite-plugin-singlefile'

// El build sale como un único index.html autocontenido (sin servidor ni internet):
// se abre con doble clic y se puede compartir como un solo archivo.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  server: { host: '127.0.0.1', strictPort: true },
  preview: { host: '127.0.0.1', strictPort: true },
  build: { target: 'es2022', outDir: 'dist', chunkSizeWarningLimit: 4000 },
  test: { environment: 'node', include: ['pruebas/**/*.test.js'], testTimeout: 60000 },
})
