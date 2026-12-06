import { cpSync, mkdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const root = fileURLToPath(new URL('.', import.meta.url));

// Direct HTTP hosts have no module resolver or .vue compiler. Ship one self-contained
// settings module alongside the TS output. The main app build imports the source.
const panelEntry = resolve(root, 'src/ui/system/mount.ts');
const staticPanel = {
  plugins: [vue()],
  publicDir: false,
  build: {
    outDir: 'prototype/js/runtime', emptyOutDir: false,
    license: { fileName: 'system-panel.LICENSE.md' },
    rollupOptions: {
      input: panelEntry, preserveEntrySignatures: 'strict',
      output: { entryFileNames: 'system-panel.js' },
    },
  },
};

export default defineConfig(({ mode }) => mode === 'static-panel' ? staticPanel : {
  base: './',
  appType: 'mpa',
  resolve: {
    alias: [
      { find: 'three', replacement: resolve(root, 'design-studio/vendor/three.module.js') },
      // Plain HTTP hosting uses tsc's emitted modules. Vite watches the TypeScript sources.
      { find: './runtime/system-panel.js', replacement: panelEntry },
      { find: /^\.\/runtime\/(.+)\.js$/, replacement: resolve(root, 'src/$1.ts') },
    ],
  },
  build: {
    license: true,
    rollupOptions: { input: ['index.html', 'prototype/index.html', 'design-studio/index.html'] },
  },
  plugins: [vue(), {
    name: 'lutie-static-assets',
    writeBundle({ dir }) {
      // The player resolves its chunks, performance and textures relative to their own URLs.
      const art = 'references/game-hud';
      mkdirSync(resolve(dir, art), { recursive: true });
      for (const room of ['living', 'dining', 'support']) {
        const path = `${art}/shore-${room}.png`;
        cpSync(resolve(root, path), resolve(dir, path));
      }
      for (const path of ['.nojekyll', 'prototype/vendor/koma-live', 'prototype/works/lutie']) {
        cpSync(resolve(root, path), resolve(dir, path), {
          recursive: true,
          filter(source) {
            const name = basename(source);
            return name !== '.DS_Store' && name !== '.rig-draft.json' && !name.startsWith('.rig-write.sqlite');
          },
        });
      }
    },
  }],
});
