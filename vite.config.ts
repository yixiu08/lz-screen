import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

export default defineConfig({
  define: {
    __SCREEN_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'screenjs',
      formats: ['es', 'umd'],
      fileName: (format) => (format === 'umd' ? 'screen.js' : 'longzhu-screen.js'),
    },
    rollupOptions: {
      output: {
        exports: 'default',
      },
    },
    sourcemap: true,
    target: 'es2022',
    emptyOutDir: true,
  },
  plugins: [
    {
      name: 'copy-umd-as-cjs',
      closeBundle() {
        if (!existsSync('dist/screen.js')) return;
        copyFileSync('dist/screen.js', 'dist/screen.cjs');
        if (existsSync('dist/screen.js.map'))
          copyFileSync('dist/screen.js.map', 'dist/screen.cjs.map');
      },
    },
  ],
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.ts'],
  },
});
