import { TIERS } from './runtime/game/catalog.js';
import { chargeReading, hydBand } from './runtime/game/readings.js';
import { nodeName } from './runtime/game/state.js';

const rooms = { pool: '亲水台', office: '观察室', support: '培育区', living: '客厅', dining: '餐厨' };
const climates = { still: '静水恒温', mist: '漫雾同居', tide: '以太潮汐' };
const inspirationWord = change => change > 0 ? '灵感凝聚' : '灵感消散';

// A notice describes a single change, even when several engine events describe its cause and result.
export function notices(events, next, prev) {
  const notes = new Map();
  const starName = id => next.web?.nodes?.[id]?.name ?? prev.web?.nodes?.[id]?.name ?? nodeName(id);
  const satName = id => next.web?.satellites?.[id]?.name ?? prev.web?.satellites?.[id]?.name ?? '';
  function add(key, source, icon, title, caption, names = [], value = '', tone = 'mint') {
    const note = notes.get(key);
    if (note) note.names.push(...names);
    else notes.set(key, { source, icon, title, caption, names, value, tone });
  }
  const types = new Set(events.map(e => e.type));
  const advanced = types.has('sliceAdvanced');
  const emerged = new Set(events.filter(e => e.type === 'promote' || e.type === 'hatch').map(e => e.id));
  for (const e of events) {
    const gain = !['settle', 'summary'].includes(next.phase);
    switch (e.type) {
      case 'capShrink':
        if (e.hyd[0] === 100 && e.hyd[1] < 100)
          add('doorSealed', 'map', 'door', '外出舱门封闭', 'HABITAT', [], '', 'amber');
        break;
      case 'roomLocked':
      case 'roomOpened': {
        const locked = e.type === 'roomLocked';
        const low = locked && next.vitals.hyd <= 20 && prev.vitals.hyd > 20;
        add(e.type, 'map', 'door', locked ? (low ? '岸上暂闭' : '区域封闭') : '重新开放',
          low ? 'LOW HYDRATION' : 'HABITAT', [rooms[e.room]], '', locked ? 'amber' : 'mint');
        break;
      }
      case 'danger':
        add(e.kind, 'map', e.kind === 'dry' ? 'drop' : 'pressure', e.kind === 'dry' ? '凝润见底' : '意识过载', 'VITAL ALERT', [], '', 'amber');
        break;
      case 'air': {
        const change = next.inspiration - prev.inspiration;
        add('air', 'map', e.to, '工况切换', 'ENVIRONMENT', [climates[e.to]], change ? inspirationWord(change) : '', e.to === 'tide' ? 'amber' : 'mint');
        break;
      }
      case 'inspiration':
        if (!advanced && !types.has('link') && !types.has('air') && gain)
          add('inspiration', 'web', 'cognition', '连线灵感', 'INSPIRATION', [], inspirationWord(e.to - e.from));
        break;
      case 'link':
        if (gain && next.inspirationSpent > prev.inspirationSpent) add('link', 'web', 'satellites', '建立连线', 'CONNECTION', [nodeName(e.from) + '与' + nodeName(e.to)], '', 'cyan');
        break;
      case 'nodeLit':
        if (gain && !emerged.has(e.id)) add('lit-' + e.tier, 'web', e.tier, '点亮', TIERS[e.tier].en, [nodeName(e.id)], '', e.tier);
        break;
      case 'seed': {
        const seed = next.web.seedSats.find(s => s.id === e.id);
        if (gain && seed) add('seed', 'web', 'satellites', '种子萌芽', 'SEED', [seed.zh], '');
        break;
      }
      case 'promote':
      case 'hatch': {
        const tier = e.type === 'promote' ? 'knowledge' : 'mind';
        if (gain) add(e.type, 'web', tier, tier === 'mind' ? '心智破茧' : '种子升格', TIERS[tier].en, [nodeName(e.id)], '', tier);
        break;
      }
      case 'budCharge': {
        const bud = next.web.starBuds.find(b => b.id === e.id);
        if (gain && bud && !emerged.has(bud.targetMindId))
          add('charge-' + e.id, 'web', 'cognition', '星蕾充能', 'STAR BUD', [bud.title], chargeReading(e.to, e.required));
        break;
      }
      case 'ambient':
      case 'ambientLost': {
        if (!gain) break;
        const ids = new Set(e.ids);
        const names = next.web.ambientSats.filter(s => ids.has(s.id)).map(s => s.zh);
        const lost = e.type === 'ambientLost';
        add(e.type, 'web', 'satellites', lost ? '伴星熄灭' : '伴星萌发', 'SATELLITE', names, '', lost ? 'muted' : 'cyan');
        break;
      }
      case 'nodeLost':
        if (gain) add('lost', 'web', 'perception', '星点熄灭', 'AFTERGLOW', [nodeName(e.id)], '', 'muted');
        break;
      case 'item': {
        const item = next.items.find(i => i.id === e.id);
        if (gain && item) add('item-' + item.kind, 'archive', 'sense-' + item.kind, '收存', 'RELIC', [item.name], '', 'amber');
        break;
      }
      case 'institute':
        if (gain) add('institute', 'archive', 'archive', '研究所回函', 'INSTITUTE', [e.decision === 'hide' ? '保留秘密' : '如实上报']);
        break;
      case 'graph_changed': {
        if (!gain) break;
        const promotedIds = new Set((e.promotions ?? []).map(p => p.nodeId));
        if (promotedIds.size) {
          add('promote', 'web', 'knowledge', '伴星升格', 'PROMOTE', [...promotedIds].map(starName), '', 'knowledge');
        }
        const born = (e.bornNodeIds ?? []).filter(id => !promotedIds.has(id));
        if (born.length) {
          add('lit', 'web', 'cognition', '星辰点亮', 'STAR', born.map(starName), '', 'cyan');
        }
        if ((e.addedEdgeIds ?? []).length && next.inspirationSpent > prev.inspirationSpent) {
          const pairs = e.addedEdgeIds
            .map(id => next.web?.edges?.[id]?.ends)
            .filter(Boolean)
            .map(([a, b]) => starName(a) + '与' + starName(b));
          if (pairs.length) add('link', 'web', 'satellites', '建立连线', 'CONNECTION', pairs, '', 'cyan');
        }
        if ((e.lostSatelliteIds ?? []).length) {
          const names = e.lostSatelliteIds.map(satName).filter(Boolean);
          if (names.length) add('ambientLost', 'web', 'satellites', '伴星熄灭', 'SATELLITE', names, '', 'muted');
        }
        break;
      }
      case 'ending_ready':
        add('ending', 'archive', 'archive', '本轮已归档', 'FINALE', [], '', 'amber');
        break;
    }
  }
  if (hydBand(prev.vitals) !== 'critical' && hydBand(next.vitals) === 'critical' && !types.has('roomLocked') && !types.has('danger'))
    add('low', 'map', 'drop', '凝润偏低', 'VITAL ALERT', [], '', 'amber');
  const record = prev.history.at(-1);
  if (advanced && record?.slice === prev.slice && record.lost.length)
    add('lost', 'web', 'perception', '星点熄灭', 'AFTERGLOW', record.lost.map(starName), '', 'muted');
  return [...notes.values()];
}

export function symbol(icon) {
  if (['perception', 'knowledge', 'mind'].includes(icon)) return '<b class="event-star event-star--' + icon + '"></b>';
  return icon.startsWith('sense-') ? window.Lutie.Icons.sense(icon.slice(6)) : window.Lutie.Icons.ui(icon);
}
