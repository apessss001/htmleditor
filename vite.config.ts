import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    dts({
      include: ['src'],
      outDir: 'dist',
      rollupTypes: true,
    }),
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'HTMLEditor',
      formats: ['umd', 'es'],
      fileName: (format) =>
        format === 'es' ? 'htmleditor.esm.js' : 'htmleditor.js',
    },
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        assetFileNames: 'htmleditor.[ext]',
      },
    },
    sourcemap: true,
  },
})
