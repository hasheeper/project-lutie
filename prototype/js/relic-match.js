import { icons } from './relic-icons.generated.js';

const TEMPLATE_MAP = {
  'caramel-cup': 'pudding',
  'silver-spoon': 'spoon',
  'lamp-prism': 'prism',
  'picture-leaf': 'book',
  'market-bell': 'bell',
  'sand-glass': 'shard',
  'shell-chime': 'shell',
  'tide-mirror': 'mirror',
  'ether-sand': 'etherSand',
  'ocean-shell': 'conch',
  'mimic-sample': 'slide',
  'clock-key': 'key',
  'sample-slide': 'slide',
  'twin-sample': 'flask',
  'field-scope': 'scope',
  'music-box': 'musicBox',
  'moisture-blanket': 'blanket',
  'glass-float': 'float',
  'drift-bottle': 'driftBottle',
  'nacre-shell': 'shell',
  'storm-glass': 'stormGlass',
  'sound-box': 'recorder',
  'thermo-card': 'thermoCard',
  'herbarium-press': 'herbarium',
  'magnifying-glass': 'magnifier',
  'waterproof-marker': 'marker',
};

const version2 = { 'ether-sand':'starJar', 'field-scope':'telescope' };
const normalize = value => value.normalize('NFKC').toLowerCase();
const compact = value => normalize(value).replace(/[\p{P}\s]/gu,'');
const trailingItemNouns = /^[油粉液剂膏水酒盒套壳柄片单布绳罩座架杯碗盘桶瓶]/u;
function englishRule(word) {
  const words = normalize(word).match(/[a-z0-9]+/g);
  const pattern = new RegExp('(?<![a-z0-9])' + words.join('[\\p{P}\\s]+') + '(?![a-z0-9])','gu');
  return {term:words.join(''), pattern};
}
function compare(a,b) {
  return b.points - a.points || b.priority - a.priority || (a.id === b.id ? 0 : a.id < b.id ? -1 : 1);
}

export function createRelicMatcher(iconList) {
  const paths = Object.fromEntries(iconList.map(({id,svg}) =>
    [id, '<g stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none">' + svg + '</g>']));
  const rules = iconList.map(({id, priority, zh, en, excludeZh=[]}) => ({
    id, priority, exclude:excludeZh.map(compact), zh:zh.map(compact), en:en.map(englishRule),
  }));

  function matchField(value) {
    if (typeof value !== 'string' || !value) return;
    const text = compact(value);
    const original = normalize(value);
    let best;
    for (const rule of rules) {
      if (rule.exclude.some(term=>text.includes(term))) continue;
      function score(term, suffix) {
        if (trailingItemNouns.test(suffix)) return;
        const points = Math.max(0,180 - 45 * [...suffix].length) + 8 * [...term].length + (term === text ? 40 : 0);
        const candidate = {id:rule.id, priority:rule.priority, points};
        if (!best || compare(candidate,best) < 0) best = candidate;
      }
      for (const term of rule.zh) {
        const pos = text.lastIndexOf(term);
        if (pos < 0 || (term.length === 1 && !text.endsWith(term))) continue;
        score(term, text.slice(pos+term.length));
      }
      if (!/[a-z]/.test(original)) continue;
      for (const {term,pattern} of rule.en) {
        const last = [...original.matchAll(pattern)].at(-1);
        if (last) score(term, compact(original.slice(last.index + last[0].length)));
      }
    }
    return best;
  }

  function matchRelicKey(item) {
    if (!item) return null;
    const id = item.templateId;
    if (item.templateVersion === 2 && Object.hasOwn(version2,id)) return version2[id];
    if (Object.hasOwn(TEMPLATE_MAP,id)) return TEMPLATE_MAP[id];
    if (Object.hasOwn(paths,item.iconId)) return item.iconId;
    const primary = matchField(item.iconHint) ?? matchField(item.name);
    if (primary) return primary.id;
    const tags = Array.isArray(item.tags) ? item.tags : [];
    return [...tags,item.sensory].map(matchField).filter(Boolean).sort(compare)[0]?.id ?? null;
  }

  return { RELIC_PATHS: paths, relicKey: matchRelicKey };
}

const defaultMatcher = createRelicMatcher(icons);
export const RELIC_PATHS = defaultMatcher.RELIC_PATHS;
export const relicKey = defaultMatcher.relicKey;
