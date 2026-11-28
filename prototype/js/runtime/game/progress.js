export function initialProgress() {
    return { version: 1, discoveries: [], pending: [], connections: [], emergences: [] };
}
export function discover(progress, id, options) {
    if (progress.discoveries.includes(id))
        return progress;
    return {
        ...progress,
        discoveries: [...progress.discoveries, id],
        pending: options.pending ? [...progress.pending, id] : progress.pending,
        emergences: options.emerged ? [...progress.emergences, id] : progress.emergences,
    };
}
export function viewDiscoveries(progress) {
    return progress.pending.length ? { ...progress, pending: [] } : progress;
}
function uniqueIds(value, allowed) {
    return Array.isArray(value) && value.every(id => allowed.has(id)) && new Set(value).size === value.length;
}
/** Only hydrate records whose references exist in this edition of the concept web. */
export function readProgress(data, concepts) {
    if (!data || typeof data !== 'object')
        return initialProgress();
    const record = data;
    const discoverable = new Set(concepts.filter(node => !node.lit && !node.sealed).map(node => node.id));
    if (record.version !== 1 || !uniqueIds(record.discoveries, discoverable))
        return initialProgress();
    const discovered = new Set(record.discoveries);
    const minds = new Set(concepts.filter(node => node.tier === 'mind' && discovered.has(node.id)).map(node => node.id));
    if (!uniqueIds(record.pending, discovered) || !uniqueIds(record.emergences, minds)
        || record.emergences.length !== minds.size)
        return initialProgress();
    const known = new Set([...discovered, ...concepts.filter(node => node.lit).map(node => node.id)]);
    const validPair = (pair) => Array.isArray(pair) && pair.length === 2
        && pair[0] !== pair[1] && pair.every(id => known.has(id));
    if (!Array.isArray(record.connections) || !record.connections.every(validPair))
        return initialProgress();
    return {
        version: 1, discoveries: record.discoveries, pending: record.pending,
        connections: record.connections, emergences: record.emergences,
    };
}
