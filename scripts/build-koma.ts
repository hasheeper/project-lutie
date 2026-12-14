import { build } from 'tsup'
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import { sharedFiles, sharedImport, runtime } from './shared-runtime.ts'
import { createHash } from 'node:crypto'
import { manifest } from '@koma/protocol'
const release = '0.5.0'
const root = 'dist-koma/lutie.koma-app'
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
// Authored notes remain editable data in the installed work, outside the compiled entry.
await rm(root+'/lorebooks',{recursive:true,force:true})
await cp('lorebooks',root+'/lorebooks',{recursive:true})
await cp('presentation',root+'/presentation',{recursive:true})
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
  protocolVersion: 1,
  viewSchemaVersion: 1,
  entries: { shared, lorebooks:'lorebooks', surface: 'prototype/index.html', server: { path: 'server/index.mjs', sha256 } },
})
await writeFile(root + '/manifest.json', JSON.stringify(data, null, 2) + '\n')
