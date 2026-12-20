import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'
import { readLoreBooks } from '@koma/protocol/lore-files'

export const personaSource = fileURLToPath(new URL('../characters/lutie/profile.yaml', import.meta.url))
export const loreRoot = fileURLToPath(new URL('../lorebooks/', import.meta.url))

function save(name: string, value: unknown) {
  const data = JSON.stringify(value, null, 2) + '\n'
  // Vite imports the source JSON. Plain HTTP and the packaged surface import the static copy.
  for (const path of ['../src/llm/', '../prototype/js/runtime/llm/']) {
    const directory = new URL(path, import.meta.url)
    const output = new URL(name + '.generated.json', directory)
    if (existsSync(output) && readFileSync(output, 'utf8') === data) continue
    mkdirSync(directory, {recursive: true})
    writeFileSync(output, data)
  }
}

// Ship only the fields selected for performance. Keep the research notes in the author's YAML.
export function buildPersona() {
  const { character, writer } = parse(readFileSync(personaSource, 'utf8'))
  const { baseTiers, room, whisper, examples } = character.personality.performance
  if (!Array.isArray(baseTiers) || !baseTiers.every(tier => [0, 1, 2, 3].includes(tier))) {
    throw new Error('Invalid performance.baseTiers in ' + personaSource)
  }
  if (typeof writer?.voiceprint !== 'string' || !writer.voiceprint.trim() ||
      room.voiceprint !== '{{voiceprint}}' || whisper.voiceprint !== '{{voiceprint}}') {
    throw new Error('Both room and whisper require writer.voiceprint in ' + personaSource)
  }
  const traits = room.base.map(({ description }: { description: string }) => description)
  const template = { baseTiers, room: { ...room, base: traits.join('\n') }, whisper, examples }
  const fields = [...Object.values(template.room), ...Object.values(whisper), examples]
  if (fields.some(value => typeof value !== 'string') || traits.some((text: unknown) => typeof text !== 'string')) {
    throw new Error('Invalid character.personality.performance in ' + personaSource)
  }
  // Standalone reads the same age pages and trailing constant notes as the Hosted primary book.
  const book = readLoreBooks(loreRoot).find(book => book.scope === 'primary')
  if (!book) throw new Error('Missing primary lorebook')
  const ages = Array.from({ length: 8 }, (_, index) => {
    const page = book.entries.find(entry => entry.activation === 'conditional' &&
      entry.match?.cycle === index + 1 && Object.keys(entry.match).length === 1)
    if (!page) throw new Error('Missing growth page for year ' + (index + 1))
    return page.body.replace(/^[^：\n]*：/, '')
  })
  const after = book.enabled === false ? [] : book.entries
    .filter(entry => entry.slot === 'world_lore_after' && entry.activation === 'constant' && !entry.sourceField)
    .map(entry => entry.body)
  save('persona', { writer, template })
  const places = Object.fromEntries(book.entries.flatMap(entry =>
    book.enabled !== false && entry.activation === 'conditional' && entry.match?.place && Object.keys(entry.match).length === 1
      ? [[entry.match.place, entry.body]] : []))
  save('habitat', { ages, after, places })
}

if (import.meta.main) buildPersona()
