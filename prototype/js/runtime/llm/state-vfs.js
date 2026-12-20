import { sceneVoice } from "../game/cognitive-tier.js";
import { liveStars, liveEdges, starMetrics } from "../game/concept-graph.js";
import { sceneFocus, scenePlace } from "../game/scenes-v3.js";
import { readStar } from "../game/view-v3.js";
import { DESTINATIONS, itemTemplate } from "../game/outings.js";
import { eventBoundItem } from "../game/event-director.js";
import { cycleOfV3, elapsedLabel, isRecentSlice } from "../game/season-v3.js";
import { isRoom, ROOM_NAMES, ROOMS } from "../game/state.js";
import { projectState, memoryBudget, estimateTokens } from "../hosted/state-vfs.js";
import { airLabels, compileItemSensory, compilePhysiologyCue, loreTextFilter, lostWords, memoryBoundary, recognized } from "./perception.js";
const grades = ['心智觉醒', '熟悉渐丰', '初生朦胧'];
function directoryEntry(run, node) {
    const view = readStar(run.web, node);
    const grade = view.isMind ? grades[0] : view.fullness.kind === 'hollow' ? grades[2] : grades[1];
    return { 名称: node.name, 质地: grade };
}
function itemEvidence(run, item) {
    const presented = run.turn?.presentedItemId;
    const eventFocus = run.cycle < 7 && eventBoundItem(run)?.id === item.id;
    const prior = run.history.filter(h => (h.room === item.room || h.presentedItemId === item.id)
        && h.slice >= (item.slice ?? 0) && h.slice < run.slice);
    return { id: item.id, 名称: item.name, 模板: item.templateId, 潜在概念: itemTemplate(item.templateId)?.target,
        已认识: !!recognized(run, item), 本场展示: presented === undefined ? 'unknown' : presented === item.id,
        ...(eventFocus && { 事件聚焦: true }),
        展示经历: prior.some(h => h.presentedItemId === item.id) ? (presented === item.id ? '再次' : '曾经展示') :
            prior.some(h => h.presentedItemId === undefined) || presented === undefined ? 'unknown' :
                presented === item.id ? '首次' : '尚未展示' };
}
function focusIds(run, scope) {
    if (scope.review)
        return new Set(scope.review);
    const { turn, web } = run;
    const focus = new Set();
    const brief = scope.whisper ? undefined : turn?.sceneBrief;
    const named = new Set([brief?.focus, ...(Array.isArray(brief?.relatedStars) ? brief.relatedStars : [])]);
    const last = run.whispersThisSlice?.at(-1);
    const topic = [scope.input, last?.input, last?.reply].join(' ');
    if (!scope.whisper && turn) {
        const place = scenePlace(run);
        if (turn.finale) {
            for (const id of turn.finale.choice.nodeIds)
                focus.add(id);
            if (isRoom(place))
                focus.add(ROOMS[place].focus);
        }
        else if (place === 'window') {
            focus.add('water');
        }
        else if (!isRoom(place) || web.nodes[ROOMS[place].focus]?.alive) {
            focus.add(sceneFocus(run).focus);
        }
        const item = run.items.find(i => i.id === turn.presentedItemId);
        const target = item && itemTemplate(item.templateId)?.target;
        if (target && web.nodes[target]?.alive)
            focus.add(target);
        const special = turn.special;
        if (special?.kind === 'bud') {
            const bud = web.buds.find(b => b.id === special.budId);
            for (const id of bud?.parentIds ?? [])
                focus.add(id);
        }
    }
    for (const star of liveStars(web)) {
        if (named.has(star.id) || named.has(star.name) || topic.includes(star.name))
            focus.add(star.id);
    }
    for (const sat of Object.values(web.satellites)) {
        if (sat.status !== 'attached' || !topic.includes(sat.name))
            continue;
        const at = sat.attachment;
        if (at.kind === 'star')
            focus.add(at.starId);
        else
            for (const id of web.edges[at.edgeId]?.ends ?? [])
                focus.add(id);
    }
    // A room's default star may still be dark. A fallback must not add another
    // root when the brief, an item or the player's words already supply one.
    if (!focus.size && !scope.whisper && turn) {
        const fallback = web.nodes.water?.alive ? 'water' : sceneFocus(run).focus;
        if (fallback)
            focus.add(fallback);
    }
    for (const entry of scope.lens ?? []) {
        if (entry.target !== 'path' || !entry.id.startsWith('/graph/nodes/'))
            continue;
        const id = entry.id.slice('/graph/nodes/'.length);
        if (entry.mode === 'suppress' || entry.mode === 'de_emphasize')
            focus.delete(id);
        else if (web.nodes[id]?.alive)
            focus.add(id);
    }
    return focus;
}
function* graphNodes(run, scope, clean) {
    const web = run.web;
    const roots = focusIds(run, scope);
    // Only the original roots can select an edge. Neighbours may contribute their own satellites.
    const edges = new Set(liveEdges(web).filter(e => e.ends.every(id => web.nodes[id]?.alive)));
    const settings = new Map(scope.lens?.filter(l => l.target === 'path').map(l => [l.id, l.mode]));
    const hidden = (id) => settings.get('/graph/nodes/' + id) === 'suppress';
    const adjacent = new Set([...edges].filter(e => {
        const mode = settings.get('/graph/edges/' + e.id);
        return mode !== 'suppress' && !e.ends.some(hidden) && (mode || e.ends.some(id => roots.has(id)));
    }));
    const local = new Set([...roots, ...[...adjacent].flatMap(e => e.ends)]);
    yield { path: '/graph/edge_count', tier: 'ephemeral', visibility: 'public', read: { 0: () => ({ count: edges.size }) } };
    for (const node of Object.values(web.nodes)) {
        const entry = () => directoryEntry(run, node);
        yield { path: `/graph/nodes/${node.id}`, tier: 'persistent', visibility: 'masked',
            focusable: node.alive, touched: node.alive && local.has(node.id) && !hidden(node.id),
            persist: () => node,
            read: {
                0: () => node.alive ? { star: { ...entry(), 编号: node.id, 地点: node.place } } : undefined,
                2: () => ({ ...node, ...starMetrics(web, node.id) }),
            },
            writer: { 0: () => node.alive ? { star: { ...entry(), 名称: clean(node.name) } } : undefined } };
    }
    const names = (e) => e.ends.map(id => web.nodes[id].name);
    for (const edge of Object.values(web.edges)) {
        const active = edges.has(edge);
        const nearby = adjacent.has(edge);
        if (edge.status === 'pending' || edge.createdSlice !== undefined) {
            const hook = edge.status === 'pending' ? 'open' : active ? 'settled' :
                edge.status === 'split' ? 'superseded' : 'expired';
            yield { path: `/hooks/pending/${edge.id}`, tier: 'persistent', visibility: 'gm_only', hook,
                touched: nearby || (hook === 'open' && edge.ends.some(id => roots.has(id))),
                persist: () => hook,
                read: { 0: () => ({ pending: { id: edge.id, 星: names(edge), 切面: edge.createdSlice } }),
                    1: () => hook === 'settled' ? { settled: names(edge).join(' — ') } : undefined, 2: () => ({ hook, edge }) } };
        }
        const bridge = () => nearby && edge.bridgeZh ? names(edge).join(' — ') + '：' + edge.bridgeZh : undefined;
        yield { path: `/graph/edges/${edge.id}`, tier: 'persistent', visibility: 'masked',
            touched: nearby, focusable: active,
            persist: () => edge,
            read: {
                1: () => active && (nearby || scope.season || scope.settlement)
                    ? { pair: names(edge), impression: bridge() } : undefined,
                2: () => edge,
            },
            writer: { 1: () => {
                    const text = bridge();
                    return text ? { impression: clean(text) } : undefined;
                } } };
    }
    for (const sat of Object.values(web.satellites)) {
        const at = sat.attachment;
        const selected = settings.get('/graph/satellites/' + sat.id);
        const eligible = sat.status === 'attached' && (at.kind === 'star' ? web.nodes[at.starId]?.alive :
            edges.has(web.edges[at.edgeId]) && web.edges[at.edgeId].bridgeZh !== sat.name);
        const visible = () => {
            if (sat.status !== 'attached')
                return;
            if (at.kind === 'star') {
                const host = web.nodes[at.starId];
                if (host?.alive && !hidden(at.starId) && (local.has(at.starId) || selected))
                    return host.name + ' · ' + sat.name;
            }
            else {
                const edge = web.edges[at.edgeId];
                if (edge && eligible && (adjacent.has(edge) || selected) && !edge.ends.some(hidden) &&
                    settings.get('/graph/edges/' + at.edgeId) !== 'suppress')
                    return names(edge).join(' — ') + '：' + sat.name;
            }
        };
        const impression = (filter) => {
            const text = visible();
            return text ? { impression: filter(text) } : undefined;
        };
        yield { path: `/graph/satellites/${sat.id}`, tier: 'persistent', visibility: 'masked',
            focusable: !!eligible, touched: !!visible() && selected !== 'suppress',
            persist: () => sat,
            read: { 1: () => impression(s => s), 2: () => sat }, writer: { 1: () => impression(clean) } };
    }
}
// Join by slice once. Replay button labels are navigation, not a narrative memory.
function* experiences(run, scope, clean) {
    const featured = new Set(scope.stage?.keySnapshots.flatMap(s => s.memoryId ? [s.memoryId] : []));
    const faded = memoryBoundary(run);
    const recent = scope.season ? [] : scope.recent ?? [];
    const quotes = new Set(recent.map(e => e.quote));
    const history = new Map(run.history.map(entry => [entry.slice, entry]));
    const memories = new Map(run.snapshots.map(memory => [memory.slice, memory]));
    const emphasized = (target, id) => !!scope.lens?.some(l => l.target === target && l.id === id && l.mode === 'emphasize');
    // Host episodes carry no slice. Their quote is a performed line of one local snapshot.
    const sliceOfQuote = new Map();
    for (const entry of run.history)
        if (entry.quote)
            sliceOfQuote.set(entry.quote, entry.slice);
    for (const memory of run.snapshots) {
        for (const beat of memory.replay?.beats ?? [])
            if (!sliceOfQuote.has(beat.text))
                sliceOfQuote.set(beat.text, memory.slice);
        sliceOfQuote.set(memory.quote, memory.slice);
    }
    const promoted = new Map();
    for (const sat of Object.values(run.web.satellites)) {
        const star = sat.promotedTo && run.web.nodes[sat.promotedTo];
        if (star)
            promoted.set(star.bornSlice, [...(promoted.get(star.bornSlice) ?? []), star.id]);
    }
    const slices = new Set([...history.keys(), ...memories.keys()]);
    for (const slice of [...slices].sort((a, b) => a - b)) {
        const entry = history.get(slice), memory = memories.get(slice);
        const outing = entry?.outing ?? memory?.outing;
        const line = (writer) => {
            if (memory && (featured.has(memory.id) || scope.coveredScenePaths?.has('/memories/' + memory.id)))
                return;
            if (scope.season && slice === run.slice && run.turn?.script)
                return;
            const facts = [];
            if (outing?.mode === 'solo') {
                const item = run.items.find(i => i.id === entry?.itemId || i.slice === slice);
                facts.push('露缇在观察窗等 Yuma 回来');
                if (item)
                    facts.push('Yuma 带回了' + (writer ? compileItemSensory(item, run) : item.name));
            }
            else {
                const room = entry?.room ?? memory?.room;
                facts.push(outing ? '随 Yuma 提箱去了' + DESTINATIONS[outing.dest] :
                    memory?.replay?.where ?? (isRoom(room) ? ROOM_NAMES[room] : '观察窗'));
                const quote = memory?.quote ?? entry?.quote;
                const verbatim = !writer || isRecentSlice(run.slice, slice) || emphasized('path', '/memories/' + (memory?.id ?? slice));
                if (quote && verbatim && !quotes.has(quote) && !(writer && faded(quote)))
                    facts.push(quote);
            }
            for (const id of new Set([...(entry?.gained ?? []), ...(promoted.get(slice) ?? [])])) {
                const star = run.web.nodes[id];
                if (star?.alive)
                    facts.push('记起了' + star.name);
            }
            if (entry?.lost?.length)
                facts.push('有些词想不起来了');
            const when = elapsedLabel(run.slice, slice);
            const text = (writer ? when : '第' + cycleOfV3(slice) + '年（' + when + '）') + ' · ' + facts.join(' · ');
            return { experience: writer ? clean(text) : text };
        };
        yield { path: `/memories/${(memory?.id ?? slice)}`, tier: 'persistent', visibility: 'masked',
            persist: () => memory && { id: memory.id, nodeId: memory.nodeId, slice, quote: memory.quote },
            read: { 1: () => line(false), 2: () => ({ entry, memory }) }, writer: { 1: () => line(true) } };
    }
    // An episode is already in the host ledger. Project it through today's vocabulary only.
    const used = new Set(scope.stage?.keySnapshots.map(s => s.quote));
    for (const episode of recent) {
        const { digest, quote } = episode;
        const background = scope.lens?.some(l => l.target === 'episode' && l.id === episode.episodeId && l.mode === 'de_emphasize');
        const slice = sliceOfQuote.get(quote);
        const when = slice === undefined ? undefined : elapsedLabel(run.slice, slice);
        const verbatim = slice === undefined || isRecentSlice(run.slice, slice) || emphasized('episode', episode.episodeId);
        const parts = (background || digest.includes(quote) ? [digest] : [digest, quote]).filter(text => {
            if (used.has(text))
                return false;
            used.add(text);
            return true;
        });
        if (!parts.length)
            continue;
        const experience = [when, ...parts].filter(Boolean).join(' · ');
        const told = [when, ...parts.filter(text => verbatim || text !== quote)].filter(Boolean).join(' · ');
        yield { path: `/episodes/${episode.episodeId}`, tier: 'persistent', visibility: 'masked',
            read: { 1: () => ({ experience }) }, writer: { 1: () => ({ experience: clean(told) }) } };
    }
}
export function* lutieState(run, scope = {}) {
    const clean = loreTextFilter(run);
    for (const promise of run.promises ?? []) {
        const hook = promise.status === 'cancelled' ? 'superseded' : promise.status === 'fulfilled' ? 'settled' : 'open';
        yield { path: `/promises/${promise.id}`, tier: 'persistent', visibility: 'gm_only', hook,
            persist: () => promise, read: { 2: () => promise } };
    }
    for (const load of run.unresolvedLoads) {
        yield { path: `/loads/${load.id}`, tier: 'persistent', visibility: 'gm_only',
            persist: () => load, read: { 0: () => ({ load }), 2: () => load } };
    }
    yield { path: '/run/first_solo', tier: 'persistent', visibility: 'gm_only',
        persist: () => run.firstSolo, read: { 2: () => run.firstSolo } };
    yield { path: '/persona/state', tier: 'persistent', visibility: 'gm_only',
        persist: () => run.persona, read: { 0: () => ({ persona: run.persona }), 2: () => run.persona } };
    yield { path: '/persona/tier', tier: 'ephemeral', visibility: 'gm_only',
        read: { 0: () => ({ tier: run.turn?.voice?.tier ?? sceneVoice(run).tier }) } };
    yield { path: '/vitals/body', tier: 'ephemeral', visibility: 'public',
        read: { 0: () => ({ body: compilePhysiologyCue(run).map(text => clean(text)) }), 2: () => run.vitals } };
    yield { path: '/vitals/air', tier: 'ephemeral', visibility: 'public',
        read: { 0: () => ({ air: clean(airLabels[run.air]) }), 2: () => run.air } };
    const weather = () => run.seasonBrief.title + ' · ' + run.seasonBrief.summary;
    yield { path: '/vitals/season', tier: 'ephemeral', visibility: 'masked',
        read: { 0: () => ({ weather: weather() }), 2: () => run.seasonBrief }, writer: { 0: () => ({ weather: clean(weather()) }) } };
    yield* graphNodes(run, scope, clean);
    const place = scope.whisper ?? scenePlace(run);
    const presented = scope.whisper ? null : run.turn?.presentedItemId;
    for (const item of new Map(run.items.map(item => [item.id, item])).values()) {
        const here = item.room === place || presented === item.id;
        const known = !!recognized(run, item);
        const path = `/items/${encodeURIComponent(item.id)}`;
        const selected = scope.lens?.some(l => l.target === 'path' && l.id === path && l.mode !== 'suppress');
        const summary = () => here || known ? { present: here, knownItem: known ? clean(item.name) : undefined } : undefined;
        yield { path, tier: 'persistent', visibility: 'masked', focusable: item.id !== presented && (here || known),
            touched: here || selected || (!!known && !!scope.input?.includes(item.name)),
            persist: () => ({ item, recognition: run.recognitions?.find(r => r.itemId === item.id) }),
            read: { 0: summary, 1: () => here || item.id === run.turn?.itemId ? { item: itemEvidence(run, item) } : undefined,
                2: () => ({ item, ...itemEvidence(run, item), 展示切面: run.history.filter(h => h.presentedItemId === item.id).map(h => h.slice) }) },
            writer: { 0: summary, 1: () => here ? { sensation: clean((item.id === presented ? 'Yuma 递到面前的东西：' : '') +
                        compileItemSensory(item, run)) } : selected && known ? { impression: clean(compileItemSensory(item, run)) } : undefined } };
    }
    const last = run.lastDecay;
    const recent = new Set(last && last.slice >= run.slice - 1 ? [
        ...last.extinguishedNodeIds.map(id => run.web.nodes[id]?.name),
        ...last.extinguishedSatelliteIds.map(id => run.web.satellites[id]?.name),
    ] : []);
    for (const word of lostWords(run)) {
        const negative = () => clean(word, '已经想不起的词');
        yield { path: `/lost_words/${encodeURIComponent(word)}`, tier: 'persistent', visibility: 'masked',
            persist: () => word,
            read: { 0: () => ({ lost: word }), 1: () => recent.has(word) ? { recent: word } : undefined, 2: () => last },
            writer: { 0: () => ({ lost: negative() }), 1: () => recent.has(word) ? { recent: negative() } : undefined } };
    }
    yield* experiences(run, scope, clean);
    const whispers = run.whispersThisSlice ?? [];
    const count = () => ({ whisperCount: whispers.length });
    yield { path: '/whispers/current', tier: 'ephemeral', visibility: 'masked',
        read: { 0: count, 1: () => ({ whispers }), 2: () => whispers },
        writer: { 0: count, 1: () => ({ whispers: whispers.map(w => ({ source: w.source, input: clean(w.input), reply: clean(w.reply) })) }) } };
    yield { path: '/hooks/nextSeasonMemo', tier: 'persistent', visibility: 'gm_only',
        hook: 'open', persist: () => run.nextSeasonMemo,
        read: { 0: () => run.nextSeasonMemo ? { memo: run.nextSeasonMemo } : undefined, 2: () => run.nextSeasonMemo } };
    const focus = focusIds(run, scope);
    for (const brewing of run.brewingPool ?? []) {
        yield { path: `/hooks/brewing/${encodeURIComponent(brewing.id)}`, tier: 'persistent', visibility: 'gm_only',
            hook: 'open', touched: brewing.nodeIds.some(id => focus.has(id)), persist: () => brewing,
            read: { 0: () => ({ brewing }), 2: () => brewing } };
    }
    for (const bud of run.web.buds) {
        yield { path: `/hooks/buds/${bud.id}`, tier: 'persistent', visibility: 'gm_only',
            hook: bud.status === 'crystallized' ? 'settled' : 'open',
            touched: bud.parentIds.some(id => focus.has(id)) || !!scope.input?.includes(bud.concept.name),
            persist: () => bud,
            read: { 0: () => ({ bud }), 1: () => bud.status === 'crystallized' ? { settled: bud.concept.name } : undefined, 2: () => bud } };
    }
    const special = run.turn?.special;
    for (const slot of run.cradle) {
        const core = () => scope.profile?.cabinet.find(c => c.id === slot.coreId);
        yield { path: `/cradle/${slot.coreId}`, tier: 'persistent', visibility: 'gm_only',
            persist: () => slot,
            read: { 0: () => ({ slot }), 2: () => slot } };
        const reunion = special?.kind === 'reunion' && special.coreId === slot.coreId;
        yield { path: `/cabinet/${slot.coreId}`, tier: 'persistent', visibility: 'masked',
            persist: core,
            read: { 1: () => reunion || scope.season ? { core: core() } : undefined, 2: core },
            writer: { 1: () => reunion ? { familiarity: clean('一个熟悉的触感又靠近了。') } : undefined } };
    }
    yield { path: '/research/instruments', tier: 'persistent', visibility: 'gm_only',
        persist: () => run.research, read: { 2: () => run.research } };
    if (run.ending) {
        const ending = run.ending;
        yield { path: '/run/ending', tier: 'persistent', visibility: 'gm_only',
            persist: () => ({ stageId: ending.stage.stageId, coreIds: ending.coreIds, completedAt: ending.completedAt }),
            read: { 2: () => ending } };
        for (const id of ending.coreIds) {
            if (run.cradle.some(slot => slot.coreId === id))
                continue;
            const core = () => scope.profile?.cabinet.find(c => c.id === id);
            yield { path: `/cabinet/${id}`, tier: 'persistent', visibility: 'gm_only', persist: core, read: { 2: core } };
        }
    }
}
// Lens entries are applied only to already-filtered Writer values. Directory
// names and prohibitions stay complete even for an unusually large vocabulary.
function selectFacts(run, scope, perspective) {
    const nodes = [...lutieState(run, scope)];
    const allowed = new Set(nodes.filter(n => n.focusable).map(n => n.path));
    const lens = new Map();
    if (perspective === 'writer')
        for (const entry of scope.lens ?? []) {
            if (entry.target === 'path' && allowed.has(entry.id))
                lens.set(entry.id, entry);
            if (entry.target === 'episode')
                lens.set('/episodes/' + entry.id, entry);
        }
    const clean = loreTextFilter(run);
    const used = { directory: 0, scene: 0, history: 0 };
    const foreground = [];
    const facts = projectState(nodes, { perspective });
    const priority = (path) => lens.has(path) ? 0 : path.startsWith('/memories/') ? 2 : 1;
    const ordered = facts.slice().sort((a, b) => priority(a.path) - priority(b.path));
    // Fit recent snapshots before older ones, then render retained facts in their original order.
    const previous = ordered.filter(f => priority(f.path) === 2).reverse();
    const selected = new Set();
    for (const fact of [...ordered.filter(f => priority(f.path) !== 2), ...previous]) {
        const { path, value } = fact;
        const entry = lens.get(path);
        if (entry?.mode === 'suppress')
            continue;
        const partition = path.startsWith('/episodes/') ? 'history' : fact.lod === 0 ? 'directory' : 'scene';
        const text = value.experience ?? value.impression ?? value.sensation ?? value.star?.名称;
        let cue = '';
        if (entry?.mode === 'emphasize' && text && run.turn?.special?.kind !== 'reunion') {
            const hint = entry.hint && clean(entry.hint);
            cue = [text, hint].filter(Boolean).join(' · ');
        }
        else if (entry?.mode === 'de_emphasize' && text && !value.star) {
            const short = '背景 · ' + [...text].slice(0, 24).join('');
            if (value.experience)
                value.experience = short;
            else if (value.impression)
                value.impression = short;
            else
                value.sensation = short;
        }
        if (value.whispers?.length) {
            const kept = [];
            let left = memoryBudget.scene - used.scene;
            for (const row of [...value.whispers].reverse()) {
                const cost = estimateTokens(row.input + row.reply) + 14;
                if (cost > left)
                    break;
                kept.unshift(row);
                left -= cost;
            }
            value.whispers = kept;
        }
        const cost = estimateTokens(cue || (value.experience ? '· ' + value.experience + '\n' : JSON.stringify(value)));
        const required = value.load || value.persona || value.tier !== undefined || value.lost || value.star || value.pending || value.brewing || value.bud ||
            value.sensation || value.item || value.whispers || value.body || value.air || value.slot || value.core;
        if (!required && used[partition] + cost > memoryBudget[partition])
            continue;
        used[partition] += cost;
        if (cue) {
            foreground.push(cue);
            if (!value.star)
                continue;
        }
        selected.add(fact);
    }
    return { facts: facts.filter(f => selected.has(f)), foreground, used };
}
export function readMemory(run, scope, perspective) {
    const { facts, foreground, used } = selectFacts(run, scope, perspective);
    function all(key) {
        const values = [];
        for (const { value } of facts) {
            const field = value[key];
            if (field != null)
                values.push(field);
        }
        return values;
    }
    const stars = all('star');
    const groups = grades.flatMap(grade => {
        const names = stars.filter(star => star.质地 === grade).map(star => star.名称);
        return names.length ? [grade + '（' + names.join('、') + '）'] : [];
    });
    return {
        common: { 身体: all('body')[0], 工况: all('air')[0], 风物: all('weather')[0],
            已经想不起的词: all('lost'), 上次退潮刚失去的词: all('recent'), 相连的印象: [...new Set(all('impression'))],
            在场信物数: all('present').filter(Boolean).length, 已认识的信物: [...new Set(all('knownItem'))],
            实线数: all('count')[0], 低语数: all('whisperCount')[0] },
        loads: all('load'), persona: all('persona')[0], tier: all('tier')[0],
        foreground, used, settled: all('settled'),
        groups, stars, experiences: all('experience'), whispers: all('whispers')[0] ?? [], senses: all('sensation'),
        familiarity: all('familiarity')[0], items: all('item'), pairs: all('pair'), pending: all('pending'),
        brewing: all('brewing'), memo: all('memo')[0], buds: all('bud'), cores: all('core'), slots: all('slot'),
    };
}
