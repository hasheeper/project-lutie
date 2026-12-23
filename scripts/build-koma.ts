import { build } from 'tsup'
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises'
import { basename, dirname } from 'node:path'
import { sharedFiles, sharedImport, runtime } from './shared-runtime.ts'
import { buildPersona } from './build-persona.ts'
import { createHash } from 'node:crypto'
import { manifest } from '@koma/protocol'
const {version: release, koma} = JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'))
const root = 'dist-koma/lutie.koma-app'
const studioRuntimeFiles = [
  'design-studio/overview.js',
  'design-studio/model.js',
  'design-studio/contours.js',
  'design-studio/rendering.js',
  'design-studio/batching.js',
  'design-studio/finishes.js',
  'design-studio/map-details.js',
  'design-studio/map-architecture.js',
  'design-studio/map-habitat.js',
  'design-studio/space.mjs',
  'design-studio/vendor/three.module.js',
  'design-studio/vendor/LICENSE',
]
buildPersona()
await rm(root, {recursive:true, force:true})
await build({
  entry: { index: 'src/koma-app/server-entry.ts' },
  outDir: root + '/server',
  format: ['esm'],
  platform: 'node',
  loader: {'.md':'text'},
  esbuildPlugins: [{
    name: 'verified-game-modules',
    setup(bundler) {
      bundler.onResolve({ filter: /\.ts$/ }, args => {
        if (!args.importer) return
        const file = sharedImport(args.path, args.importer)
        if (file) return { path: '../' + runtime + file, external: true }
      })
    },
  }],
  target: 'node26',
  outExtension: () => ({ js: '.mjs' }),
  noExternal: [/.*/],
  splitting: false,
  clean: true,
  minify: true,
})
await build({
  entry: { 'bridge-client': 'src/hosted/bridge-client.ts', 'state-vfs': 'src/hosted/state-vfs.ts' },
  outDir: 'prototype/js/runtime/hosted',
  format: ['esm'],
  platform: 'browser',
  target: 'es2022',
  noExternal: [/.*/],
  splitting: false,
  clean: true,
  minify: true,
})
// Authored notes and self-contained surface assets ship inside the installed work, outside the compiled server entry.
await cp('lorebooks', root + '/lorebooks', {
  recursive: true,
  filter: src => !basename(src).startsWith('.'),
})
await cp('presentation', root + '/presentation', {
  recursive: true,
  filter: src => !basename(src).startsWith('.'),
})
await cp('prototype', root + '/prototype', {
  recursive: true,
  filter(src) {
    const name = basename(src)
    return (
      name !== '.DS_Store' &&
      name !== 'studio-shots.html' &&
      name !== '.rig-draft.json' &&
      !name.startsWith('.rig-write.sqlite')
    )
  },
})
for (const file of studioRuntimeFiles) {
  await mkdir(dirname(root + '/' + file), { recursive: true })
  await cp(file, root + '/' + file)
}
await cp('references/audio', root + '/references/audio', {
  recursive: true,
  filter: src => !basename(src).startsWith('.'),
})
await cp('references/game-hud', root + '/references/game-hud', {
  recursive: true,
  filter(src) {
    const name = basename(src)
    return !name.startsWith('.') && name !== 'source' && !/\.(png|psd)$/i.test(name)
  },
})
const sha256 = createHash('sha256')
  .update(await readFile(root + '/server/index.mjs'))
  .digest('hex')
const shared: Record<string, string> = {}
for (const file of sharedFiles()) {
  const path = runtime + file
  await mkdir(dirname(root + '/' + path), { recursive: true })
  await cp(path, root + '/' + path)
  shared[path] = createHash('sha256').update(await readFile(path)).digest('hex')
}
const data = manifest.parse({
  appId: 'lutie',
  catalog: {title:'光与水的孩子',cover:'presentation/cover.webp'},
  release,
  saveLine: koma.saveLine,
  minStageVersion: koma.minStageVersion,
  protocolVersion: 1,
  viewSchemaVersion: 1,
  entries: { shared, publicDirs:['prototype','references','design-studio'], lorebooks:'lorebooks', surface: 'prototype/index.html', server: { path: 'server/index.mjs', sha256 } },
})
await writeFile(root + '/manifest.json', JSON.stringify(data, null, 2) + '\n')
