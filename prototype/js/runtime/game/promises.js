const statuses = ['open', 'echoed', 'fulfilled', 'cancelled'];
export function validChanges(value) {
    return Array.isArray(value) && value.length <= 2 && value.every(item => item &&
        (item.id === undefined || typeof item.id === 'string') && Number.isInteger(item.turn) && item.turn > 0 &&
        ['player', 'lutie', 'yuma'].includes(item.speaker) && statuses.includes(item.status) &&
        typeof item.quote === 'string' && item.quote.trim() && item.quote.length <= 300 &&
        Array.isArray(item.keywords) && item.keywords.length >= 1 && item.keywords.length <= 4 &&
        item.keywords.every((word) => typeof word === 'string' && word.trim().length >= 2 &&
            word.length <= 16 && item.quote.includes(word)));
}
function locate(scene, proposal) {
    const { turn, quote, speaker } = proposal;
    const decisions = scene.decisions ?? [];
    if (turn > decisions.length + 1)
        return;
    const pick = decisions[turn - 2];
    if (speaker === 'player') {
        if (!pick || pick.label !== quote)
            return;
        return { origin: pick.custom ? 'player_input' : 'player_option' };
    }
    const first = pick ? pick.afterBeat + 1 : 0;
    const last = decisions[turn - 1]?.afterBeat ?? scene.beats.length - 1;
    const beat = scene.beats.findIndex((line, i) => i >= first && i <= last && line.speaker === speaker && line.text === quote);
    if (beat < 0)
        return;
    return { beat, origin: speaker === 'lutie' ? 'character_wish' : 'writer_dialogue' };
}
const uncertain = /[?？“”「」『』"‘’]|如果|假如|要是|据说|说过|听说|问过|转述|复述|记得|也许|好像|可能|[他她你]说|别人说|[吗么呢吧]啊?[。！!…]*$/u;
const negated = /没|不|别|并非|未曾|拒绝|从未|哪有|才怪/u;
function accepts(change, old) {
    const { status, speaker, quote, keywords } = change;
    if (old && (!['open', 'echoed'].includes(old.status) || !old.keywords.some(word => quote.includes(word))))
        return false;
    if (status === 'echoed')
        return !!old;
    if (speaker === 'yuma' || uncertain.test(quote))
        return false;
    if (status === 'cancelled')
        return !!old && (old.kind === 'wish' || speaker === 'player') &&
            /取消|作废|不再|算了|收回|放弃|不用了/.test(quote) && !/没取消|不取消|没放弃|不要放弃/.test(quote);
    if (negated.test(quote))
        return false;
    if (status === 'fulfilled')
        return !!old && (old.kind === 'wish' || speaker === 'player') &&
            /实现了|终于.{1,20}了|兑现了|做到了|完成了|如约|已经.{1,24}了/.test(quote) &&
            !/以后|将来|下次|想象|希望|想起|提起|想去|梦见|答应|承诺/.test(quote);
    if (!keywords.length || (old && (old.kind !== 'wish' || speaker !== 'player')))
        return false;
    if (speaker === 'lutie')
        return /想要|好想|我想|露缇想|希望|要是能|想和|想跟|想去/.test(quote);
    return /^(?:我|我们|向她|向露缇)?(?:答应|承诺|保证|约定|说定)|我(?:会|一定|以后|下次|明天|将来).{0,16}(?:带|陪|给|和你|帮)|拉钩|一言为定/.test(quote);
}
export function settlePromises(run, scene, proposals, audit = []) {
    const rows = [...run.promises ?? []];
    const accepted = [];
    const memoryId = 'memory-' + run.runIndex + '-' + run.slice;
    const changes = Array.isArray(proposals) ? proposals.slice(0, 2) : [];
    for (const proposal of changes) {
        const change = proposal;
        const located = validChanges([change]) && locate(scene, change);
        const old = located && change.id ? rows.find(p => p.id === change.id) : undefined;
        const match = located && rows.find(p => p.keywords.some(word => change.keywords.includes(word)));
        if (!located || (change.id && !old) || (!old && match && ['open', 'echoed'].includes(match.status)) ||
            !accepts(change, old) || old?.evidence.some(e => e.memoryId === memoryId && e.turn >= change.turn)) {
            audit.push('约定未采纳 · 请核对实际选择、发言人、轮次、关键词与状态');
            continue;
        }
        const { status, turn, quote, keywords } = change;
        const proof = { ...located, status, memoryId, slice: run.slice, turn };
        const confirmed = change.speaker === 'player' && status === 'open';
        const row = {
            id: old?.id ?? 'promise-' + run.runIndex + '-' + run.slice + '-' + turn + '-' + change.speaker,
            kind: confirmed ? 'promise' : old?.kind ?? 'wish', status,
            summary: old && !confirmed ? old.summary : quote,
            keywords: old ? [...new Set([...old.keywords, ...keywords])] : [...keywords],
            evidence: [...old?.evidence ?? [], proof],
            ...(old?.previousId ? { previousId: old.previousId } : !old && match ? { previousId: match.id } : {}),
        };
        if (old)
            rows[rows.indexOf(old)] = row;
        else if (rows.some(p => p.id === row.id))
            continue;
        else
            rows.push(row);
        accepted.push(change);
    }
    return { rows, accepted };
}
export function validPromises(value, memories) {
    if (!Array.isArray(value) || new Set(value.map(p => p?.id)).size !== value.length)
        return false;
    return value.every((p) => {
        if (!p || !/^promise-\d+-\d+-\d+-(player|lutie)$/.test(p.id) || !Array.isArray(p.evidence) ||
            !p.evidence.length || !Array.isArray(p.keywords) || !p.keywords.length || !statuses.includes(p.status) ||
            p.evidence.at(-1)?.status !== p.status || p.evidence[0]?.status !== 'open')
            return false;
        let confirmed = false;
        let summary = '';
        let previous;
        const lines = [];
        for (const proof of p.evidence) {
            if (!proof || (previous && (previous.status === 'fulfilled' || previous.status === 'cancelled' ||
                proof.slice < previous.slice || (proof.slice === previous.slice && proof.turn <= previous.turn))))
                return false;
            const replay = memories.find(m => m.id === proof.memoryId && m.slice === proof.slice)?.replay;
            if (!replay || !Number.isInteger(proof.turn) || proof.turn < 1 || !statuses.includes(proof.status))
                return false;
            const pick = replay.decisions?.[proof.turn - 2];
            const line = proof.beat === undefined ? pick?.label : replay.beats[proof.beat]?.text;
            if (!line)
                return false;
            const speaker = proof.beat === undefined ? 'player' : proof.origin === 'character_wish' ? 'lutie' : 'yuma';
            const change = { turn: proof.turn, status: proof.status, quote: line, speaker, keywords: p.keywords };
            const source = locate(replay, change);
            if (!source || source.origin !== proof.origin || ('beat' in source && source.beat !== proof.beat))
                return false;
            const old = previous ? { ...p, kind: confirmed ? 'promise' : 'wish', status: previous.status } : undefined;
            if (!accepts(change, old))
                return false;
            if (proof.status === 'open') {
                summary = line;
                confirmed ||= speaker === 'player';
            }
            previous = proof;
            lines.push(line);
        }
        return p.kind === (confirmed ? 'promise' : 'wish') && p.summary === summary &&
            p.keywords.every(k => typeof k === 'string' && k.length >= 2 && lines.some(text => text.includes(k)));
    });
}
