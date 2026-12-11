import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readdirSync } from 'node:fs'

export const projectRoot = fileURLToPath(new URL('../', import.meta.url))
export const runtime = 'prototype/js/runtime/'
export function sharedFiles() {
  return [...readdirSync(resolve(projectRoot, 'src/game'))
    .filter(name => name.endsWith('.ts') && !name.endsWith('.d.ts')).map(name => 'game/' + name.replace(/\.ts$/, '.js')), 'llm/codec.js'].sort()
}

// Preserve module identity for imports from the legacy static page and the TS shell alike.
export function sharedImport(specifier: string, importer: string) {
  const file = resolve(dirname(importer), specifier)
  const path = relative(projectRoot, file).replace(/^src\//, '').replace(/^prototype\/js\/runtime\//, '')
  if (/^(game\/[\w-]+|llm\/codec)\.[jt]s$/.test(path)) return path.replace(/\.ts$/, '.js')
}
