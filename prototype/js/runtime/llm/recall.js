import { EVENT_CARDS, eventPremise } from "../game/event-director.js";
import { sceneSetting } from "./context.js";
import { loreTextFilter, memoryBoundary } from "./perception.js";
// Vocabulary, never event IDs or answers. Expansions only score words present in this run.
const families = [
    ['汽车', '轿车', '轿跑'], ['火车', '列车', '铁路', '铁轨'], ['轮船', '汽船', '客轮'],
    ['照片', '相片', '相片簿'], ['图画', '绘画', '绘本', '图册', '画册'], ['白色', '雪白', '洁白'],
    ['旅行', '出游', '出行'], ['约好', '答应', '约定', '承诺'], ['礼物', '礼品', '赠礼'],
    ['开心', '高兴', '快乐'], ['紧张', '害怕', '恐惧'], ['温暖', '暖和'], ['音乐', '乐曲'],
];
const vocabulary = EVENT_CARDS.map(card => card.title);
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
        if (path)
            covered.add(path);
        if (blocked.has(episode.episodeId) || (path && blocked.has(path)) || episode.paths.some(p => blocked.has(p)))
            continue;
        const memory = path ? snapshots.get(path) : undefined;
        const lines = memory ? transcript(memory).filter(l => l.turn >= episode.startTurn && l.turn <= episode.endTurn) : [];
        docs.push({ episode, memory, title: episode.title, summary: [episode.digest, episode.summary, episode.quote].join('\n'), lines });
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
        doc.promises = run.promises.filter(p => p.evidence.some(proof => proof.memoryId === memory.id &&
            (!episode || (proof.turn >= episode.startTurn && proof.turn <= episode.endTurn))));
        if (doc.promises.length)
            doc.summary += '\n' + doc.promises.flatMap(row => row.keywords).join(' ');
    }
    return docs;
}
function rank(docs, input, titles) {
    const df = new Map();
    if (!docs.length)
        return [];
    const index = docs.map(doc => {
        const words = terms([doc.title, doc.summary, ...doc.lines.map(l => l.text)].join('\n'));
        for (const t of words.keys())
            df.set(t, (df.get(t) ?? 0) + 1);
        const length = [...words.values()].reduce((a, b) => a + b, 0);
        return { doc, words, length };
    });
    const n = index.length;
    const average = index.reduce((sum, row) => sum + row.length, 0) / n || 1;
    const entities = terms(titles.join('\n'));
    const weights = new Map();
    const original = terms(input.replace(/\bYuma\b|露缇/gi, ' ').replace(/上次|以前|当时|记得|记不记得|还记|什么|谁说|我们|那个|那些|那件|是不是|怎么|哪儿|后来|之前/g, ' '));
    function include(t, weight) {
        const frequency = df.get(t);
        if (!frequency)
            return;
        const single = Array.from(t).length === 1;
        if (single && frequency > Math.max(1, n * .16))
            return;
        if (!single && n >= 6 && frequency > n * .72)
            return;
        const idf = Math.log(1 + (n - frequency + .5) / (frequency + .5));
        const score = idf * weight * (single ? .26 : entities.has(t) ? 1.22 : 1);
        weights.set(t, Math.max(weights.get(t) ?? 0, score));
    }
    for (const t of original.keys())
        include(t, 1);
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
    return ranked.filter(row => row.value > floor && (row.strong || (!strong && (original.size === 1 || row.reasons.length > 1))))
        .slice(0, 6).map(({ doc, reasons }) => {
        const lines = doc.lines.map((line, i) => ({ i, line, value: score(terms(line.text), average) * (line.decision ? 1.35 : 1) }))
            .filter(row => row.value > 0).sort((a, b) => b.value - a.value);
        return { doc, lines, reasons: reasons.map(t => (original.has(t) ? '原词:' : '近义:') + t) };
    });
}
export function openingQuery(run) {
    const turn = run.turn;
    const item = run.items.find(i => i.id === turn?.presentedItemId);
    const scene = sceneSetting(run);
    return [scene.地点, item?.name, eventPremise(run), scene.顿悟?.念头, scene.顿悟?.主题].filter(Boolean).join(' ');
}
export function searchHistory(run, input, archive = [], lens = [], catalog = [], checking = false) {
    if (!input.trim() || run.turn?.special?.kind === 'reunion' || lens.some(x => x.target === 'book' && x.id === 'memory' && x.mode === 'suppress'))
        return [];
    const titles = [...vocabulary, ...catalog.filter(b => b.enabled !== false).flatMap(b => b.entries.map(e => e.title))];
    const clean = loreTextFilter(run);
    const faded = memoryBoundary(run);
    const docs = documents(run, archive, lens);
    const ranked = rank(docs, input, titles);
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
        const heading = episode?.title ?? memory?.replay?.where;
        const statuses = { open: '尚未实现', echoed: '后来又提过', fulfilled: '已实现', cancelled: '已取消' };
        const related = doc.promises?.filter(p => p.keywords.some(word => input.includes(word) || window.some(l => l.text.includes(word)))) ?? [];
        const notes = related.map(p => (p.kind === 'wish' ? '露缇单方心愿' : '玩家明确承诺') + '（' + statuses[p.status] + '）：' + p.summary);
        const target = [heading, lines[0]?.line.text ?? content, ...notes].join('\n');
        const blurred = faded(target, episode?.paths) || (run.cycle >= 7 && clean(target) !== target);
        const visible = window.length ? window.filter(row => !faded(row.text, episode?.paths)).map(row => row.by + '：' + row.text).join('\n') : content;
        return { id, episodeId: episode?.episodeId, checkpointId: episode?.checkpointId, path, reasons,
            startTurn: window[0]?.turn, endTurn: window.at(-1)?.turn, ...(blurred && { blurred }),
            text: blurred ? '这段旧事已经模糊，只能回应眼前听到的话。' :
                clean([heading, ...notes, visible].filter(Boolean).join('\n')) };
    }).filter((row, i, rows) => !row.blurred || i === rows.findIndex(other => other.blurred));
}
