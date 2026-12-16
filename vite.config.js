import { cpSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { sharedFiles, sharedImport, runtime } from './scripts/shared-runtime.ts';
import { buildPersona, personaSource, loreRoot } from './scripts/build-persona.ts';

const root = fileURLToPath(new URL('.', import.meta.url));

// Direct HTTP hosts have no module resolver or .vue compiler. Ship one self-contained
// settings module alongside the TS output. The main app build imports the source.
const panelEntry = resolve(root, 'src/ui/system/mount.ts');
function sharedRuntime(panel = false) {
  let building = false;
  return {
    name: 'lutie-shared-runtime', enforce: 'pre',
    buildStart() {
      buildPersona();
      this.addWatchFile(personaSource);
      this.addWatchFile(loreRoot);
    },
    // Regenerate before Vite processes changes. The imported JSON drives normal HMR.
    watchChange(file) {
      if (file === personaSource || file.startsWith(loreRoot)) buildPersona();
    },
    configResolved(config) { building = config.command === 'build'; },
    resolveId(source, importer) {
      if (!importer || (!source.startsWith('.') && !source.startsWith('/'))) return;
      const file = sharedImport(source, importer);
      if (!file) return;
      if (!building) return resolve(root, runtime, file);
      return { id: (panel ? './' : '../' + runtime) + file, external: true };
    },
    writeBundle({ dir }) {
      if (panel) return;
      for (const file of sharedFiles()) cpSync(resolve(root, runtime, file), resolve(dir, runtime, file));
    },
  };
}
const staticPanel = {
  plugins: [sharedRuntime(true), vue()],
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
    rollupOptions: { input: ['index.html', 'prototype/index.html', 'design-studio/index.html', 'design-studio/sound/index.html'] },
  },
  plugins: [sharedRuntime(), vue(), {
    name: 'lutie-static-assets',
    writeBundle({ dir }) {
      // The player resolves its chunks, performance and textures relative to their own URLs.
      for (const path of ['.nojekyll', 'prototype/vendor/koma-live', 'prototype/works/lutie']) {
        cpSync(resolve(root, path), resolve(dir, path), {
          recursive: true,
          filter(source) {
            const name = basename(source);
            return name !== '.DS_Store' && name !== '.rig-draft.json' && !name.startsWith('.rig-write.sqlite');
          },
        });
      }
      const audio = 'references/audio';
      cpSync(resolve(root, audio), resolve(dir, audio), {
        recursive: true,
        filter: source => !basename(source).startsWith('.'),
      });
    },
  }],
});
