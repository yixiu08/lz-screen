import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

export default defineConfig({
  root: 'demo',
  base: './',
  define: {
    __SCREEN_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    outDir: '../demo-dist',
    emptyOutDir: true,
  },
});
