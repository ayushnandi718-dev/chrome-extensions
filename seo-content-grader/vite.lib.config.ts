import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const entry = process.env.LIB_ENTRY === 'background' ? 'src/background.ts' : 'src/content/index.ts';
const fileName = process.env.LIB_ENTRY === 'background' ? 'background' : 'content';

export default defineConfig({
  build: {
    outDir: 'dist-lib',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, entry),
      formats: ['iife'],
      name: 'seoContentGrader'
    },
    rollupOptions: {
      output: {
        entryFileNames: `${fileName}.js`,
        extend: true
      }
    },
    minify: true
  }
});
