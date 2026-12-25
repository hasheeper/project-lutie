import { searchHistory } from "./recall.js";
import { currentName, liveEdges } from "../game/concept-graph.js";
import { resolveLive } from "../game/growth.js";
import { readStar } from "../game/view-v3.js";
function starIds(run, names) {
    if (!Array.isArray(names))
        return [];
    return [...new Set(names.flatMap(n => {
            const id = typeof n === 'string' && resolveLive(run.web, n);
            return id ? [id] : [];
        }))];
}
export function inspect_stars(run, names) {
    const nodeName = (id) => currentName(run.web.nodes[id]?.name ?? id);
    return starIds(run, names).map(id => {
        const node = run.web.nodes[id];
        const view = readStar(run.web, node);
        const edges = Object.values(run.web.edges)
            .filter(edge => (edge.status === 'live' || edge.status === 'pending') && edge.ends.includes(id))
            .map(edge => {
            const other = edge.ends[0] === id ? edge.ends[1] : edge.ends[0];
            return {
                id: edge.id,
                to: nodeName(other),
                status: edge.status,
                ...(edge.bridgeZh && { bridgeZh: edge.bridgeZh }),
            };
        });
        const satellites = Object.values(run.web.satellites)
            .filter(s => s.status === 'attached' && s.attachment.kind === 'star' && s.attachment.starId === id)
            .map(s => ({ id: s.id, name: s.name, source: s.source }));
        return {
            id: view.id,
            name: view.name,
            role: node.role,
            isMind: view.isMind,
            fullness: { kind: view.fullness.kind, label: view.fullness.label },
            ...(node.yumaNote && { yumaNote: node.yumaNote }),
            satellites,
            edges,
        };
    });
}
export function trace_links(run, names, depth = 1) {
    if (typeof depth !== 'number' || !Number.isSafeInteger(depth) || depth < 0)
        return { error: '深度应为非负整数' };
    const edges = liveEdges(run.web), seen = new Set(starIds(run, names));
    let frontier = [...seen];
    for (let i = 0; i < depth && frontier.length; i++) {
        const next = new Set(edges.filter(e => e.ends.some(id => frontier.includes(id))).flatMap(e => e.ends).filter(id => !seen.has(id)));
        frontier = [...next];
        for (const id of frontier)
            seen.add(id);
    }
    return { stars: [...seen].map(id => ({ id, name: currentName(run.web.nodes[id].name) })), edges: edges.filter(e => e.ends.every(id => seen.has(id))) };
}
export function recall_snapshots(run, query, slices) {
    const snapshots = run.snapshots.filter(m => !Array.isArray(slices) || slices.includes(m.slice));
    if (Array.isArray(slices) && slices.length === 1 && (typeof query !== 'string' || snapshots.some(m => m.quote === query))) {
        return snapshots.map(m => ({ slice: m.slice, quote: m.quote, place: m.location, replay: m.replay ?? null }));
    }
    if (typeof query !== 'string' || !query.trim())
        return snapshots.slice(-6).map(m => ({ id: m.id, slice: m.slice, quote: m.quote }));
    return searchHistory({ ...run, snapshots }, query).map(({ path, startTurn, endTurn, reasons, text }) => {
        const memory = snapshots.find(m => '/memories/' + m.id === path);
        return { id: memory.id, slice: memory.slice, startTurn, endTurn, reasons, text };
    });
}
export function runTool(run, tool, args) {
    switch (tool) {
        case 'inspect_stars': return inspect_stars(run, args.names);
        case 'trace_links': return trace_links(run, args.names, args.depth);
        case 'recall_snapshots': return recall_snapshots(run, args.query, args.slices);
        default: return { error: '未知的查阅方式，可用 inspect_stars、trace_links、recall_snapshots' };
    }
}
