import { advanceSlice } from './runtime/game/engine-v3.js';
import { hydBand, hydLabels, pressBand, pressLabels } from './runtime/game/readings.js';
import { placeNames } from './scene-backgrounds.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// Independent tasks can finish together. Only their display is paced in the showcase.
function pace(session) {
  let pending = Promise.resolve();
  return event => {
    pending = pending.then(() => {
      if (!session.isLive()) return;
      session.activity(event);
      return wait(event.label ? 440 : 150);
    });
    return pending;
  };
}

async function report(publish, id, label, work, receipt) {
  const [result] = await Promise.all([Promise.resolve().then(work), publish({ id, type: 'start', label })]);
  await publish({ id, type: 'response', label: receipt(result) });
  await publish({ id, type: 'complete' });
  return result;
}

export function showcaseTransitions(L, game, prepareScene) {
  const presence = L.AgentPresence;
  const isCurrent = before => game.select(state => state === before);

  async function prepare(before, { kind, room, origin, title, en }, collect) {
    if (!isCurrent(before) || presence.isActive() || L.Passage.busy()) return null;
    const mode = L.store.get('mode');
    let session;
    await L.Passage.cross(kind, () => {
      if (!isCurrent(before)) return;
      L.Console.close();
      session = presence.showTransition({ title, en });
    }, { room, origin });
    if (!session) return null;

    try {
      const result = await collect(pace(session));
      if (session.isLive() && isCurrent(before)) return { session, result };
    } catch (error) {
      console.warn('Showcase preparation failed.', error);
      session.freeze('error');
      await wait(1100);
    }
    await session.hide();
    if (isCurrent(before) && (mode === 'map' || mode === 'web')) L.Console.open(mode);
    return null;
  }

  async function enterScene(before, prelude, { title, room, origin }) {
    if (prelude === before) return;
    const config = { kind: 'map', title, room, origin, en: 'SCENE · PREPARING' };
    const prepared = await prepare(before, config, async publish => {
      const { vitals, turn, items } = prelude.run;
      const item = items.find(entry => entry.id === turn.itemId);
      const conditions = report(publish, 'vitals', '正在读取露缇此刻的状态…',
        () => [hydLabels[hydBand(vitals)], pressLabels[pressBand(vitals)]],
        ([hyd, press]) => `凝润${hyd}，心绪${press}`);
      const opening = report(publish, 'opening', '正在整理这一幕的开场…', () => {
        const scene = prepareScene(prelude);
        if (scene.next.run.phase !== 'theatre') throw new Error('Missing opening scene.');
        return scene;
      }, () => '已收到开场回应');
      const props = item && report(publish, 'item', '正在查阅随行信物…', () => item.name, name => `已备好「${name}」`);
      const [scene] = await Promise.all([opening, conditions, props]);
      await report(publish, 'scene', '正在对齐场景画面…',
        () => Promise.all([scene.load, L.rigReady]), () => `${placeNames[scene.room]}的画面已就绪`);
      return scene;
    });
    if (!prepared) return;
    const { session, result: scene } = prepared;
    await L.Passage.cross('map', () => {
      if (session.isLive() && isCurrent(before)) game.update(() => scene.next);
      session.hide({ instant: true });
    }, { room: scene.room });
  }

  async function finishSeason() {
    const before = game.select(state => state);
    if (before.run.phase !== 'web_step') return;
    const config = { kind: 'slice', title: '本季切片演算中', en: 'AGENT · PROCESSING' };
    const prepared = await prepare(before, config, async publish => {
      const view = game.get();
      const memory = view.memories.at(-1);
      const live = new Map(view.nodes.filter(node => node.alive).map(node => [node.id, node]));
      const star = live.get(memory?.nodeId) ?? live.values().next().value;
      const journal = report(publish, 'journal', '正在调取观测手记…', () => view.snapshotCount,
        count => `已核对 ${count} 段观测留影`);
      const graph = star && report(publish, 'graph', `正在辨认「${star.name}」的星脉…`, () => {
        const edge = view.edges.find(edge => edge.status === 'live' && edge.ends.includes(star.id) && edge.ends.every(id => live.has(id)));
        return edge && live.get(edge.ends.find(id => id !== star.id));
      }, other => other ? `已核对「${star.name}」与「${other.name}」的星线` : `「${star.name}」的星光${star.stability.label}`);
      await Promise.all([journal, graph]);
      return report(publish, 'season', '正在收束本季观测…', () => advanceSlice(before), next =>
        next.run.phase === 'summary' ? '本轮观测汇总已就绪' : `下季「${next.run.seasonBrief.title}」已就绪`);
    });
    if (!prepared) return;
    const { session, result: next } = prepared;
    if (next.run.phase === 'summary') session.hide({ instant: true });
    game.update(() => next);
  }

  return {
    enterScene, finishSeason,
    // The ceremony owns the HUD lock from here. Release the Agent's first.
    revealSeason: () => presence.isActive() ? presence.hide() : undefined,
  };
}
