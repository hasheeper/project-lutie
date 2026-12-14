import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const validRooms = new Set(['pool', 'wetdeck', 'office', 'support', 'living', 'dining', 'bedroom']);
const validAirs = new Set(['still', 'mist', 'tide']);

type RawCard = {
  id: string;
  kind: 'fixed' | 'incident';
  title: string;
  rooms: string[];
  cycleRange: [number, number];
  requireStars?: string[];
  requireItemTemplate?: string;
  air?: string[];
  teaser: string;
  brief: string;
};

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
  const title = meta.title?.trim();
  const teaser = meta.teaser?.trim();
  const rooms = parseList(meta.rooms ?? '');
  const range = parseList(meta.cycleRange ?? '').map(Number);
  const requireStars = parseList(meta.requireStars ?? '');
  const air = parseList(meta.air ?? '');
  const rawItem = meta.requireItemTemplate?.trim();
  const requireItemTemplate = rawItem && rawItem !== 'null' ? rawItem.replace(/^['"]|['"]$/g, '') : undefined;
  const brief = match[2].trim();

  if (!id || !title || !teaser || !brief) throw new Error(`Missing required fields in ${file}`);
  if (kind !== expectedKind) throw new Error(`Kind mismatch in ${file}: expected ${expectedKind}, got ${kind}`);
  if (!rooms.length || rooms.some((r) => !validRooms.has(r))) throw new Error(`Invalid rooms in ${file}`);
  if (range.length !== 2 || !Number.isInteger(range[0]) || !Number.isInteger(range[1]) || range[0] < 1 || range[1] > 8 || range[0] > range[1]) {
    throw new Error(`Invalid cycleRange in ${file}`);
  }
  if (air.some((a) => !validAirs.has(a))) throw new Error(`Invalid air in ${file}`);

  return {
    id,
    kind,
    title,
    rooms,
    cycleRange: [range[0], range[1]],
    ...(requireStars.length && { requireStars }),
    ...(requireItemTemplate && { requireItemTemplate }),
    ...(air.length && { air }),
    teaser,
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
  title: string;
  rooms: readonly RoomId[];
  cycleRange: readonly [number, number];
  requireStars?: readonly string[];
  requireItemTemplate?: string;
  air?: readonly AirMode[];
  teaser: string;
  brief: string;
}>;

export const EVENT_CARDS: readonly EventCard[] = ${JSON.stringify(cards, null, 2)} as const;
`;

writeFileSync(join(root, 'src/game/event-catalog.ts'), output);
console.log(`Built ${cards.length} event cards -> src/game/event-catalog.ts`);
