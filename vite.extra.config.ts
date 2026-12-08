import { defineConfig } from 'vite';

/** Side entries that must stay out of the UMD `screenjs` bundle. */
export default defineConfig({
  build: {
    emptyOutDir: false,
    sourcemap: true,
    target: 'es2022',
    lib: {
      entry: {
        grok: 'src/grok/commentator.ts',
        adapters: 'src/adapters/index.ts',
        react: 'src/react/stage.ts',
        vue: 'src/vue/stage.ts',
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: ['react', 'vue'],
    },
  },
});
