import { chargeReading } from './runtime/game/readings.js';
import { NODES } from './runtime/game/catalog.js';
import { settleSlice } from './runtime/game/state.js';
import { captureMemory } from './memory-record.js';

const nodes = new Map(NODES.map(n => [n.id, n]));

// The game records new concepts and dates ambient satellites. Seeds have no
// birth date; remember their identities now, including seeds granted by an outing.
export function settleWithLedger(before) {
  const next = settleSlice(before);
  if (next === before) return before;
  const old = new Set(before.web.seedSats.map(seed => seed.id));
  const seedIds = next.web.seedSats.filter(seed => !old.has(seed.id)).map(seed => seed.id);
  const entry = { ...next.history.at(-1), seedIds };
  const memory = { ...next.snapshots.at(-1), replay: captureMemory(before) };
  return { ...next, history: [...next.history.slice(0, -1), entry], snapshots: [...next.snapshots.slice(0, -1), memory] };
}

export function seasonDiscoveries(run) {
  const entry = run.history.at(-1);
  if (entry?.slice !== run.slice) return [];
  const result = [];
  for (const id of new Set([...entry.gained, ...run.web.pendingReveal])) {
    const n = nodes.get(id);
    if (!n || !run.web.litNodes.includes(id)) continue;
    const promoted = run.web.seedSats.some(s => s.promoted && s.targetKnowledgeId === id);
    const title = promoted ? '种子升格' : n.tier === 'mind' ? '心智破茧' : '点亮';
    result.push({ id, title, name: n.zh, icon: n.tier });
  }
  for (const seed of run.web.seedSats) {
    const born = Array.isArray(entry.seedIds) ? entry.seedIds.includes(seed.id)
      : entry.changes.includes('种子萌芽 · ' + seed.zh);
    if (born && !seed.promoted && run.web.litNodes.includes(seed.hostId))
      result.push({ id: seed.id, title: '种子萌芽', name: seed.zh, icon: 'knowledge' });
  }
  for (const sat of run.web.ambientSats) {
    if (sat.bornSlice === run.slice && !sat.lost)
      result.push({ id: sat.id, title: '伴星萌发', name: sat.zh, icon: 'satellites' });
  }
  return result;
}

export function ledgerGains(run) {
  const entry = run.history.at(-1);
  if (entry?.slice !== run.slice) return [];
  const groups = new Map();
  function add(title, name, icon) {
    const key = title + '/' + icon;
    if (!groups.has(key)) groups.set(key, { title, names: [], icon });
    groups.get(key).names.push(name);
  }
  for (const star of seasonDiscoveries(run)) add(star.title, star.name, star.icon);
  const item = entry.itemId && run.items.find(i => i.id === entry.itemId);
  if (item) add('带回', item.name, 'sense-' + item.kind);
  // Read historical log entries without rewriting the stored observations.
  for (const change of entry.changes) {
    const charge = /^(.+)　\d+ → (\d+) \/ (\d+)$/u.exec(change);
    if (charge) {
      add(chargeReading(Number(charge[2]), Number(charge[3])), charge[1], 'cognition');
      continue;
    }
    const [title, ...tail] = change.split(' · ');
    if (title === '如实上报') { add(title, '补给增加，观察趋密', 'archive'); continue; }
    if (title === '伴星飞散') { add(title, '', 'satellites'); continue; }
    if (['点亮', '种子升职', '星蕾破茧', '种子萌芽', '伴星萌发'].includes(title) ||
        (title === '带回' && item)) continue;
    add(title, tail.join(' · '), title.includes('研究所') || title.includes('上报') ? 'archive' : 'cognition');
  }
  return [...groups.values()];
}
