import { FIRST_MEETING } from "../game/nursery-memory.js";
import { currentName, liveStars } from "../game/concept-graph.js";
import { EVENT_CARDS, eventBoundItem, eventById, eventPremise } from "../game/event-director.js";
import { elapsedLabel } from "../game/season-v3.js";
import { sceneSetting } from "./context.js";
import { loreTextFilter, memoryBoundary, recognized, reunionFilter, yumaPerspectiveText } from "./perception.js";
// Vocabulary, never event IDs or answers. Expansions only score words present in this run.
const families = [
    ['汽车', '轿车', '轿跑'], ['火车', '列车', '铁路', '铁轨'], ['轮船', '汽船', '客轮'],
    ['照片', '相片', '相片簿'], ['图画', '绘画', '绘本', '图册', '画册'], ['白色', '雪白', '洁白'],
    ['旅行', '出游', '出行'], ['约好', '答应', '约定', '承诺'], ['礼物', '礼品', '赠礼'],
    ['开心', '高兴', '快乐'], ['紧张', '害怕', '恐惧'], ['温暖', '暖和'], ['音乐', '乐曲'],
];
const vocabulary = EVENT_CARDS.map(card => card.title);
// Option labels reuse the same stage verbs and roles every scene. They name how
// a line is played, never which shared event it points back to.
const stagecraft = /合上手记|手记|研究员|老师|认输|打趣|忘掉|手心|掌心|手背|轻轻|慢慢|一下|一起|看看|试试|继续|顺便|今天|现在|这里|这个|这样|然后|还是|已经|可以/g;
// A fixed option needs a reference to shared history or a concrete topic from this run.
const reachBack = /上次|上回|那次|那回|那天|以前|之前|当时|还记得|记得|记不记得|约好|说好|答应过|欠条|拉钩/;
const normalize = (text) => text.normalize('NFKC').toLowerCase();
function terms(text) {
    const counts = new Map();
    const add = (term) => counts.set(term, (counts.get(term) ?? 0) + 1);
    for (const span of normalize(text).match(/\p{Script=Han}+|(?:(?!\p{Script=Han})[\p{Letter}\d])+/gu) ?? []) {
        if (!/^\p{Script=Han}/u.test(span)) {
            add(span);
            continue;
        }
        const chars = Array.from(span);
        chars.forEach((char, index) => {
            add(char);
            if (index)
                add(chars[index - 1] + char);
        });
    }
    return counts;
}
function transcript(memory) {
    const replay = memory.replay;
    if (!replay)
        return [];
    const rows = [];
    const decisions = replay.decisions ?? [];
    let index = 0;
    replay.beats.forEach((beat, i) => {
        const by = beat.speaker === 'lutie' ? '露缇' : beat.speaker === 'yuma' ? 'Yuma（演出）' : beat.name || '旁白';
        rows.push({ turn: index + 1, by, text: beat.text });
        if (decisions[index]?.afterBeat === i) {
            const pick = decisions[index++];
            rows.push({ turn: index + 1, by: pick.custom ? '玩家输入' : '玩家选择', text: pick.label, decision: true });
        }
    });
    return rows;
}
function documents(run, archive, lens) {
    const blocked = new Set(lens.filter(x => x.mode === 'suppress').map(x => x.id));
    const snapshots = new Map(run.snapshots.map(m => ['/memories/' + m.id, m]));
    const covered = new Set();
    const docs = [];
    for (const episode of archive) {
        const path = episode.scenePaths.find(p => snapshots.has(p));
        if (run.turn?.special?.kind === 'reunion' && !path)
            continue;
        if (path)
            covered.add(path);
        if (blocked.has(episode.episodeId) || (path && blocked.has(path)) || episode.paths.some(p => blocked.has(p)))
            continue;
        const memory = path ? snapshots.get(path) : undefined;
        const lines = memory ? transcript(memory).filter(l => l.turn >= episode.startTurn && l.turn <= episode.endTurn) : [];
        if (run.turn?.special?.kind === 'reunion') {
            // Use the bound episode to honour the Lens, but quote only this run's performed lines.
            if (memory && lines.length)
                docs.push({ memory, title: memory.anchorKeys.join(' '), summary: memory.quote, lines });
        }
        else {
            docs.push({ episode, memory, title: episode.title, summary: [episode.digest, episode.summary, episode.quote].join('\n'), lines });
        }
    }
    for (const [path, memory] of snapshots) {
        if (covered.has(path) || blocked.has(path))
            continue;
        docs.push({ memory, title: memory.anchorKeys.join(' '), summary: memory.quote, lines: transcript(memory) });
    }
    for (const doc of docs) {
        const { memory, episode } = doc;
        if (!memory || !run.promises?.length)
            continue;
        doc.promises = run.promises.filter(p => !blocked.has('/promises/' + p.id) && p.evidence.some(proof => proof.memoryId === memory.id &&
            (!episode || (proof.turn >= episode.startTurn && proof.turn <= episode.endTurn))));
        if (doc.promises.length)
            doc.summary += '\n' + doc.promises.flatMap(row => row.keywords).join(' ');
    }
    return docs;
}
// A glass carrier alone is a prop. Moving out together can point to a remembered wish.
function outingTopic(run, input, lens) {
    if (run.turn?.finale || !/出门|外出|出游|旅行|去外面|带(?:她|你|我|露缇)出去|玻璃盒.{0,8}(?:一起走|出去|出发)/u.test(input))
        return;
    return liveStars(run.web).find(node => currentName(node.name) === '远方' &&
        !lens.some(entry => entry.mode === 'suppress' && entry.target === 'path' && entry.id === '/graph/nodes/' + node.id));
}
function rank(docs, input, titles, topic, requireTopic = false) {
    const topicName = topic && currentName(topic.name);
    const df = new Map();
    if (!docs.length)
        return [];
    const index = docs.map(doc => {
        // Old saves often keep only the node ID. An episode must have its own link
        // so we don't pull every unrelated segment of the same replay into the results.
        const bound = topic && (doc.episode ? doc.episode.paths.includes('/graph/nodes/' + topic.id)
            : doc.memory?.nodeId === topic.id || doc.memory?.anchorKeys.includes(topic.id));
        const words = terms([doc.title, doc.summary, bound ? topicName : '', ...doc.lines.map(l => l.text)].join('\n'));
        for (const t of words.keys())
            df.set(t, (df.get(t) ?? 0) + 1);
        const length = [...words.values()].reduce((a, b) => a + b, 0);
        return { doc, words, length };
    });
    const n = index.length;
    const average = index.reduce((sum, row) => sum + row.length, 0) / n || 1;
    const entities = terms(titles.join('\n'));
    const weights = new Map();
    const original = terms(input.replace(/\bYuma\b|露缇/gi, ' ').replace(/上次|以前|当时|记得|记不记得|还记|什么|谁说|我们|那个|那些|那件|是不是|怎么|哪儿|后来|之前/g, ' ').replace(stagecraft, ' '));
    function include(t, weight) {
        const frequency = df.get(t);
        if (!frequency)
            return;
        const single = Array.from(t).length === 1;
        if (single && frequency > Math.max(1, n * .16))
            return;
        if (!single && t !== topicName && n >= 6 && frequency > n * .72)
            return;
        const idf = Math.log(1 + (n - frequency + .5) / (frequency + .5));
        const score = idf * weight * (single ? .26 : entities.has(t) ? 1.22 : 1);
        weights.set(t, Math.max(weights.get(t) ?? 0, score));
    }
    for (const t of original.keys())
        include(t, 1);
    if (topicName)
        include(topicName, 1);
    for (const family of families) {
        if (family.some(term => original.has(term)))
            for (const term of family)
                include(term, .72);
    }
    function score(words, length) {
        let total = 0;
        for (const [term, w] of weights) {
            const tf = words.get(term) ?? 0;
            total += w * tf * 2.2 / (tf + 1.2 * (.25 + .75 * length / average));
        }
        return total;
    }
    const ranked = index.map(({ doc, words, length }) => {
        const reasons = [...weights.keys()].filter(t => words.has(t));
        const strong = reasons.some(t => t.length > 1);
        const value = score(words, length) + score(terms(doc.title), average) * .8;
        return { doc, value, strong, reasons };
    }).sort((a, b) => b.value - a.value);
    const strong = ranked.some(row => row.strong);
    const floor = (ranked[0]?.value ?? 0) * .22;
    // Reserve the best supported topic hit before the relative cut. A long matching
    // prop name can otherwise outrank even the memory where the wish originated.
    const match = topicName && ranked.find(row => row.reasons.includes(topicName));
    const selected = ranked.filter(row => {
        if (row === match || row.value <= floor)
            return false;
        if (requireTopic && topicName)
            return row.reasons.includes(topicName);
        return row.strong || (!strong && (original.size === 1 || row.reasons.length > 1));
    });
    if (match)
        selected.unshift(match);
    return selected.slice(0, 6).map(({ doc, reasons }) => {
        const lines = doc.lines.map((line, i) => ({ i, line, value: score(terms(line.text), average) * (line.decision ? 1.35 : 1) }))
            .filter(row => row.value > 0).sort((a, b) => b.value - a.value);
        return { doc, lines, reasons: reasons.map(t => (original.has(t) ? '原词:' : '近义:') + t) };
    });
}
function openingCard(run) {
    const card = eventById(run.turn?.eventId);
    if (!card || !run.nurseryMemory || card.id !== FIRST_MEETING)
        return card;
    return { ...card, teaser: run.activeEventCue?.teaser ?? card.teaser, writerContext: eventPremise(run) };
}
function openingItems(run) {
    const presented = run.items.find(item => item.id === run.turn?.presentedItemId);
    return [...new Set([presented, eventBoundItem(run)].flatMap(item => item ? [item.name] : []))];
}
export function openingQuery(run) {
    const scene = sceneSetting(run);
    const event = openingCard(run);
    return [...openingItems(run), event?.title, event?.teaser, eventPremise(run), scene.顿悟?.念头, scene.顿悟?.主题].filter(Boolean).join(' ');
}
// A prop must be the one actually presented or bound to the scene. For a card,
// require a distinctive phrase rather than a single shared room or action word.
function openingEvidence(run, input) {
    const items = openingItems(run);
    const card = openingCard(run);
    const phrases = new Set();
    if (card) {
        const headline = (card.title + ' ' + card.teaser).replace(/露缇/g, ' ').replace(stagecraft, ' ');
        for (const text of [headline, card.writerContext ?? '']) {
            for (const span of text.replace(/露缇/g, ' ').replace(stagecraft, ' ').match(/\p{Script=Han}{4,}/gu) ?? []) {
                for (let i = 0; i <= span.length - 4; i++) {
                    const phrase = span.slice(i, i + 4);
                    // The scene can supply a more specific phrase, but it must still
                    // share a bigram with the card's subject, not just a stage direction.
                    if ([0, 1, 2].some(j => headline.includes(phrase.slice(j, j + 2))))
                        phrases.add(phrase);
                }
            }
        }
    }
    return (doc) => {
        if (doc.promises?.some(p => (p.status === 'open' || p.status === 'echoed') && p.keywords.some(word => input.includes(word))))
            return true;
        const evidence = [doc.title, doc.summary, ...doc.lines.filter(line => !line.decision).map(line => line.text)].join('\n');
        if (items.some(name => input.includes(name) && evidence.includes(name)))
            return true;
        for (const phrase of phrases)
            if (input.includes(phrase) && evidence.includes(phrase))
                return true;
        return false;
    };
}
// Allow choice-triggered fact-check recall when the choice either explicitly reaches back
// or names a distinctive learned star, recognized keepsake, or open/echoed promise keyword.
function namesDistinctRunTopic(run, input) {
    // The carrier is a room prop. Its material alone doesn't name the learned concept.
    for (const node of Object.values(run.web.nodes)) {
        if (node.isInstinctBase)
            continue;
        const name = currentName(node.name);
        const label = name === '玻璃' ? input.replaceAll('玻璃盒', '') : input;
        if (name.length >= 2 && label.includes(name))
            return true;
    }
    for (const item of run.items) {
        if (recognized(run, item) && item.name.length >= 2 && input.includes(item.name))
            return true;
    }
    for (const p of run.promises ?? []) {
        if ((p.status === 'open' || p.status === 'echoed') && p.keywords.some(k => k.length >= 2 && input.includes(k)))
            return true;
    }
    return false;
}
// Default view already carries the shared background. Only the player's own words, an
// option that reaches back or names a learned star/keepsake/promise, or a concrete opening cue reaches the foreground.
export function recallFor(run, input, cue, archive = [], lens = [], catalog = [], profile) {
    return retrieve(run, input, archive, lens, catalog, cue, profile);
}
export function searchHistory(run, input, archive = [], lens = [], catalog = [], checking = false, opening = false, profile) {
    return retrieve(run, input, archive, lens, catalog, checking ? 'verify' : opening ? 'opening' : 'free', profile);
}
function retrieve(run, input, archive, lens, catalog, cue, profile) {
    if (!input.trim() || lens.some(x => x.target === 'book' && x.id === 'memory' && x.mode === 'suppress'))
        return [];
    const checking = cue === 'verify', opening = cue === 'opening';
    const topic = opening || checking ? undefined : outingTopic(run, input, lens);
    const requireTopic = cue === 'choice' && !reachBack.test(input) && !namesDistinctRunTopic(run, input);
    if (requireTopic && !topic)
        return [];
    const titles = [...vocabulary, ...catalog.filter(b => b.enabled !== false).flatMap(b => b.entries.map(e => e.title))];
    const clean = run.turn?.special?.kind === 'reunion' ? reunionFilter(run, profile) : loreTextFilter(run);
    const faded = memoryBoundary(run);
    // A reunion may verify this run's performed lines, never the cabinet or an unbound digest.
    const docs = documents(run, archive, lens);
    const eligible = opening ? docs.filter(openingEvidence(run, input)) : docs;
    const ranked = rank(eligible, input, titles, topic, requireTopic);
    if (checking) {
        // A deictic question may have no lexical overlap. Give the read-only verifier a bounded
        // second choice of reachable excerpts, never the archive or any future card text.
        const seen = new Set(ranked.map(row => row.doc));
        for (const doc of docs.filter(d => !seen.has(d)).sort((a, b) => (b.memory?.slice ?? 0) - (a.memory?.slice ?? 0)).slice(0, 48)) {
            const i = doc.lines.findIndex(l => l.text === (doc.episode?.quote ?? doc.memory?.quote));
            ranked.push({ doc, reasons: ['查证目录'], lines: i < 0 ? [] : [{ line: doc.lines[i], i, value: 1 }] });
        }
    }
    return ranked.map(({ doc, lines, reasons }) => {
        const { episode, memory } = doc;
        const path = memory && '/memories/' + memory.id;
        const id = episode?.episodeId ?? path;
        const center = lines[0]?.line.turn;
        const selected = new Set();
        let left = 225;
        // Fetch only in-range performed lines. Never quote an unchosen option or truncate a denial.
        function take(i) {
            const line = doc.lines[i];
            if (!line || !center || Math.abs(line.turn - center) > 1 || selected.has(i))
                return;
            const size = line.by.length + line.text.length + 3;
            if (size > left)
                return;
            left -= size;
            selected.add(i);
        }
        for (const hit of lines.slice(0, 3))
            take(hit.i);
        doc.lines.forEach((line, i) => { if (line.decision)
            take(i); });
        if (lines.length)
            for (const delta of [-1, 1, -2, 2])
                take(lines[0].i + delta);
        const premise = !checking && !!run.turn && !run.turn.script;
        const window = doc.lines.filter((row, i) => selected.has(i) && !(premise && row.decision));
        const content = [episode?.digest, episode?.quote ?? memory?.quote].filter(Boolean).join(' · ').slice(0, 220);
        const where = episode?.title ?? memory?.replay?.where;
        const heading = [memory && '[' + elapsedLabel(run.slice, memory.slice) + ']', where].filter(Boolean).join(' ') || undefined;
        const statuses = { open: '尚未实现', echoed: '后来又提过', fulfilled: '已实现', cancelled: '已取消' };
        const related = doc.promises?.filter(p => p.keywords.some(word => input.includes(word) || word === topic?.name || window.some(l => l.text.includes(word)))) ?? [];
        const notes = related.map(p => (p.kind === 'wish' ? '露缇单方心愿' : '玩家明确承诺') + '（' + statuses[p.status] + '）：' + p.summary);
        const target = [heading, lines[0]?.line.text ?? content, ...notes].join('\n');
        const blurred = faded(target, episode?.paths) || (run.cycle >= 7 && clean(target) !== target);
        const visible = window.length ? window.filter(row => !faded(row.text, episode?.paths)).map(row => row.by + '：' + row.text).join('\n') : content;
        const yumaLines = window.length ? window.map(row => row.by + '：' + row.text).join('\n') : content;
        const yumaRaw = [heading, ...notes, yumaLines].filter(Boolean).join('\n');
        const yumaFact = blurred && run.cycle >= 7 && run.turn?.special?.kind !== 'reunion' ? yumaPerspectiveText(run, yumaRaw).trim() : '';
        const fallbackBlurred = '这段旧事已经模糊，只能回应眼前听到的话。';
        return { id, episodeId: episode?.episodeId, checkpointId: episode?.checkpointId, path, reasons,
            startTurn: window[0]?.turn, endTurn: window.at(-1)?.turn, ...(blurred && { blurred }),
            text: blurred
                ? (yumaFact
                    ? '[事实核对 · Yuma 记得的原事（露缇已模糊，仅作事实参考不强迫翻旧账）]\n' + yumaFact
                    : fallbackBlurred)
                : clean([heading, ...notes, visible].filter(Boolean).join('\n')) };
    }).filter((row, i, rows) => row.text && (!row.blurred || row.text !== '这段旧事已经模糊，只能回应眼前听到的话。' || i === rows.findIndex(other => other.blurred && other.text === row.text)));
}
