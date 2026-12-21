import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readLoreBooks } from '@koma/protocol/lore-files';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const loreBooks = readLoreBooks(join(root, 'lorebooks'));
const gmLoreRefs = new Set(
  loreBooks.flatMap((book) =>
    book.entries.filter((entry) => entry.activation === 'gm').map((entry) => `${book.bookId}/${entry.id}`),
  ),
);
const validRooms = new Set(['pool', 'wetdeck', 'office', 'support', 'living', 'dining', 'bedroom']);
const validAirs = new Set(['still', 'mist', 'tide']);
const validTriggers = new Set(['first_solo']);
const validScopes = new Set(['profile', 'run']);

type RawCard = {
  id: string;
  kind: 'fixed' | 'incident';
  scope?: 'profile' | 'run';
  minRunIndex?: number;
  title: string;
  rooms: string[];
  cycleRange: [number, number];
  sliceRange?: [number, number];
  requireStars?: string[];
  requireItemTemplate?: string;
  air?: string[];
  lore?: string[];
  trigger?: 'first_solo';
  teaser: string;
  writerContext?: string;
  brief: string;
};

function splitWriterContext(body: string): { writerContext?: string; brief: string } {
  const heading = /^##\s*现场背景(?:（Writer\s*可见）|\(Writer\s*可见\))?\s*$/m;
  const match = heading.exec(body);
  if (!match) return { brief: body.trim() };
  const start = match.index + match[0].length;
  const rest = body.slice(start);
  const nextHeading = /\n##\s+/.exec(rest);
  const end = nextHeading ? start + nextHeading.index : body.length;
  const writerContext = body.slice(start, end).trim();
  const brief = (body.slice(0, match.index) + body.slice(end)).trim();
  return { ...(writerContext ? { writerContext } : {}), brief: brief || body.trim() };
}

function parseList(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'null' || trimmed === '[]') return [];
  const inner = trimmed.startsWith('[') && trimmed.endsWith(']') ? trimmed.slice(1, -1) : trimmed;
  return inner
    .split(',')
    .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
}

function parseCard(file: string, expectedKind: 'fixed' | 'incident'): RawCard {
  const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!match) throw new Error(`Missing frontmatter in ${file}`);
  const meta: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const sep = trimmed.indexOf(':');
    if (sep < 0) throw new Error(`Invalid frontmatter line in ${file}: ${line}`);
    meta[trimmed.slice(0, sep).trim()] = trimmed.slice(sep + 1).trim();
  }
  const id = meta.id?.trim();
  const kind = meta.kind?.trim() as 'fixed' | 'incident';
  const rawScope = meta.scope?.trim();
  const scope = rawScope && rawScope !== 'null' ? (rawScope.replace(/^['"]|['"]$/g, '') as 'profile' | 'run') : undefined;
  const rawMinRun = meta.minRunIndex?.trim();
  const minRunIndex = rawMinRun && rawMinRun !== 'null' ? Number(rawMinRun) : undefined;
  const title = meta.title?.trim();
  const teaser = meta.teaser?.trim();
  const rooms = parseList(meta.rooms ?? '');
  const range = parseList(meta.cycleRange ?? '').map(Number);
  const rawSliceRange = parseList(meta.sliceRange ?? '').map(Number);
  const requireStars = parseList(meta.requireStars ?? '');
  const air = parseList(meta.air ?? '');
  const lore = parseList(meta.lore ?? '');
  const rawItem = meta.requireItemTemplate?.trim();
  const requireItemTemplate = rawItem && rawItem !== 'null' ? rawItem.replace(/^['"]|['"]$/g, '') : undefined;
  const rawTrigger = meta.trigger?.trim();
  const trigger = rawTrigger && rawTrigger !== 'null' ? (rawTrigger.replace(/^['"]|['"]$/g, '') as 'first_solo') : undefined;
  const { writerContext, brief } = splitWriterContext(match[2].trim());

  if (!id || !title || !teaser || !brief) throw new Error(`Missing required fields in ${file}`);
  if (kind !== expectedKind) throw new Error(`Kind mismatch in ${file}: expected ${expectedKind}, got ${kind}`);
  if (!rooms.length || rooms.some((r) => !validRooms.has(r))) throw new Error(`Invalid rooms in ${file}`);
  if (range.length !== 2 || !Number.isInteger(range[0]) || !Number.isInteger(range[1]) || range[0] < 1 || range[1] > 8 || range[0] > range[1]) {
    throw new Error(`Invalid cycleRange in ${file}`);
  }
  if (rawSliceRange.length) {
    if (
      rawSliceRange.length !== 2 ||
      !Number.isInteger(rawSliceRange[0]) ||
      !Number.isInteger(rawSliceRange[1]) ||
      rawSliceRange[0] < 1 ||
      rawSliceRange[1] > 42 ||
      rawSliceRange[0] > rawSliceRange[1]
    ) {
      throw new Error(`Invalid sliceRange in ${file}`);
    }
  }
  if (scope && !validScopes.has(scope)) throw new Error(`Invalid scope "${scope}" in ${file}`);
  if (minRunIndex !== undefined && (!Number.isInteger(minRunIndex) || minRunIndex < 1)) {
    throw new Error(`Invalid minRunIndex "${rawMinRun}" in ${file}`);
  }
  if (air.some((a) => !validAirs.has(a))) throw new Error(`Invalid air in ${file}`);
  if (trigger && !validTriggers.has(trigger)) throw new Error(`Invalid trigger "${trigger}" in ${file}`);
  for (const ref of lore) {
    if (!/^[a-z0-9_-]+\/[a-z0-9_-]+$/i.test(ref) || !gmLoreRefs.has(ref)) {
      throw new Error(`Unknown or non-gm lore ref "${ref}" in ${file}`);
    }
  }

  return {
    id,
    kind,
    ...(scope && { scope }),
    ...(minRunIndex !== undefined && { minRunIndex }),
    title,
    rooms,
    cycleRange: [range[0], range[1]],
    ...(rawSliceRange.length === 2 && { sliceRange: [rawSliceRange[0], rawSliceRange[1]] as [number, number] }),
    ...(requireStars.length && { requireStars }),
    ...(requireItemTemplate && { requireItemTemplate }),
    ...(air.length && { air }),
    ...(lore.length && { lore }),
    ...(trigger && { trigger }),
    teaser,
    ...(writerContext && { writerContext }),
    brief,
  };
}

function loadDir(dir: string, kind: 'fixed' | 'incident'): RawCard[] {
  const full = join(root, 'events', dir);
  return readdirSync(full)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => parseCard(join(full, name), kind));
}

const cards = [...loadDir('fixed', 'fixed'), ...loadDir('incidents', 'incident')];
const seen = new Set<string>();
for (const card of cards) {
  if (seen.has(card.id)) throw new Error(`Duplicate event card id: ${card.id}`);
  seen.add(card.id);
}

const output = `// Generated from events/fixed/*.md and events/incidents/*.md by scripts/build-events.ts.
import type { AirMode, RoomId } from './state.ts';

export type EventCard = Readonly<{
  id: string;
  kind: 'fixed' | 'incident';
  scope?: 'profile' | 'run';
  minRunIndex?: number;
  title: string;
  rooms: readonly RoomId[];
  cycleRange: readonly [number, number];
  sliceRange?: readonly [number, number];
  requireStars?: readonly string[];
  requireItemTemplate?: string;
  air?: readonly AirMode[];
  lore?: readonly string[];
  trigger?: 'first_solo';
  teaser: string;
  writerContext?: string;
  brief: string;
}>;

export const EVENT_CARDS: readonly EventCard[] = ${JSON.stringify(cards, null, 2)} as const;
`;

writeFileSync(join(root, 'src/game/event-catalog.ts'), output);
console.log(`Built ${cards.length} event cards -> src/game/event-catalog.ts`);
