import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  base: './',
  appType: 'mpa',
  resolve: {
    alias: [
      { find: 'three', replacement: resolve(root, 'design-studio/vendor/three.module.js') },
      // Plain HTTP hosting uses tsc's emitted modules. Vite watches the TypeScript sources.
      { find: /^\.\/runtime\/(.+)\.js$/, replacement: resolve(root, 'src/$1.ts') },
    ],
  },
  build: {
    rollupOptions: { input: ['index.html', 'prototype/index.html', 'design-studio/index.html'] },
  },
  plugins: [{
    name: 'lutie-static-assets',
    writeBundle({ dir }) {
      // The player resolves its chunks, performance and textures relative to their own URLs.
      for (const path of ['.nojekyll', 'prototype/vendor/koma-live', 'prototype/works/lutie']) {
        cpSync(resolve(root, path), resolve(dir, path), { recursive: true });
      }
    },
  }],
});
