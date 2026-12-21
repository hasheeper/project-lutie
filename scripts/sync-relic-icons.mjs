import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// Local, versioned artwork. Leave neither external references nor arbitrary SVG in the bundle.
const SOURCES = {
  'lutie-v1': { version: '1.0.0', license: 'project' },
  hugeicons: { version: '4.5.1', license: 'MIT' },
  lucide: { version: '1.94.0', license: 'ISC' },
  'lucide-lab': { version: '0.24.0', license: 'ISC' },
  tabler: { version: '3.60.0', license: 'MIT' },
};

const selection = JSON.parse(await readFile(new URL('./relic-icons/selection.json', import.meta.url), 'utf8'));
assert(selection.length >= 100 && selection.length <= 120, `expected 100..120 icons, got ${selection.length}`);

const licensesMd = await readFile(new URL('./relic-icons/LICENSES.md', import.meta.url), 'utf8');

const ids = new Set();
const phrases = new Map(); // normalized phrase -> { id, word, source }
const single = new Set('勺书铃螺镜石灯茶瓶信票叶花羽云');
const shape = /<(?:path|ellipse|circle|rect)(?: (?:d="[Mm][MmLlHhVvCcSsQqTtAaZz0-9.,eE+ -]+"|(?:x|y|cx|cy|r|rx|ry|width|height|opacity|stroke-dasharray)="[0-9.eE+ -]+"|transform="rotate\([0-9. -]+\)"|class="ico__fill"))+ *\/>/gu;
const forbidden = /<script|href=|xlink:|style=|javascript:|https?:|url\(|\bon[a-z]+=/iu;

// Clean any scientific notation in d/numeric attributes only? Keep exact verified geometry from selection.json.
const usedSources = new Set();
for (const entry of selection) {
  const { id, source, version, upstreamName, license, zh, en, svg, priority, excludeZh = [] } = entry;
  const expected = SOURCES[source];
  assert(expected, `unknown source "${source}" on icon "${id}"`);
  assert.equal(version, expected.version, `unpinned version "${version}" for ${source} on "${id}"`);
  assert.equal(license, expected.license, `unexpected license "${license}" for ${source} on "${id}"`);
  assert(typeof upstreamName === 'string' && upstreamName.trim().length > 0, `missing upstreamName on "${id}"`);
  usedSources.add(source);

  assert(/^[a-z][a-zA-Z0-9]*$/.test(id) && !ids.has(id), `invalid or duplicate icon id "${id}"`);
  ids.add(id);

  assert(typeof svg === 'string' && svg.trim().length > 0, `empty svg on "${id}"`);
  assert(!forbidden.test(svg), `forbidden svg construct on "${id}"`);
  const leftover = svg.replace(shape, '').trim();
  assert.equal(leftover, '', `unwhitelisted svg markup on "${id}" (${source}:${upstreamName}): ${leftover}`);

  assert(Number.isSafeInteger(priority) && Array.isArray(zh) && zh.length > 0 && Array.isArray(en), `invalid metadata on "${id}"`);
  for (const word of [...zh, ...en]) {
    const key = word.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu, '');
    assert(key, `empty normalized term "${word}" on "${id}"`);
    assert(key.length > 1 || single.has(key), `disallowed single-char term "${word}" on "${id}" (${source}:${upstreamName})`);
    const prev = phrases.get(key);
    assert(!prev, `keyword collision "${key}": "${id}" (${source}) vs "${prev?.id}" (${prev?.source}) via "${word}" / "${prev?.word}"`);
    phrases.set(key, { id, word, source });
  }
  assert(
    excludeZh.every((word) => zh.some((term) => word.includes(term))),
    `excludeZh entry must contain one of zh terms on "${id}"`,
  );
}

for (const source of usedSources) {
  if (source === 'lutie-v1') continue;
  const pkgName = source === 'hugeicons'
    ? '@hugeicons/core-free-icons'
    : source === 'lucide'
      ? 'lucide-static'
      : source === 'lucide-lab'
        ? '@lucide/lab'
        : '@tabler/icons';
  assert(licensesMd.includes(pkgName), `LICENSES.md missing attribution for ${pkgName}`);
  assert(licensesMd.includes(SOURCES[source].version), `LICENSES.md missing pinned version ${SOURCES[source].version} for ${pkgName}`);
}

// Verify template maps in relic-match.js and all 17 soloStock templates in outings.ts resolve to valid icons.
const matchSrc = await readFile(new URL('../prototype/js/relic-match.js', import.meta.url), 'utf8');
const mapMatches = [...matchSrc.matchAll(/'([a-z0-9-]+)'\s*:\s*'([a-zA-Z0-9]+)'/g)];
assert(mapMatches.length >= 25, 'expected TEMPLATE_MAP + version2 entries in relic-match.js');
const mappedTemplates = new Set();
for (const [, tplId, iconId] of mapMatches) {
  assert(ids.has(iconId), `relic-match.js maps template "${tplId}" to missing icon "${iconId}"`);
  mappedTemplates.add(tplId);
}
const outingsSrc = await readFile(new URL('../src/game/outings.ts', import.meta.url), 'utf8');
for (const [, tplId] of outingsSrc.matchAll(/templateId:\s*'([a-z0-9-]+)'/g)) {
  assert(mappedTemplates.has(tplId), `outings.ts template "${tplId}" missing from TEMPLATE_MAP in relic-match.js`);
}
for (const explicit of ['feather', 'conch', 'paperBoat', 'ticket', 'notebook', 'glassBox', 'polaroid']) {
  assert(ids.has(explicit), `required explicit icon "${explicit}" missing from selection.json`);
}

const lines = selection.map(({ source, version, upstreamName, license, ...entry }) => '  ' + JSON.stringify(entry));
await writeFile(
  new URL('../prototype/js/relic-icons.generated.js', import.meta.url),
  '// Generated by scripts/sync-relic-icons.mjs (see relic-icons.LICENSE.md for third-party icon licenses)\nexport const icons = [\n' +
    lines.join(',\n') +
    '\n];\n',
);
await writeFile(new URL('../prototype/js/relic-icons.LICENSE.md', import.meta.url), licensesMd);
