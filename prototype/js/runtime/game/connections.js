import { ASSOCIATIONS, LINKS, NODES, RECIPES } from "./catalog.js";
const catalog = NODES;
function matches([a, b], from, to) {
    return (a === from && b === to) || (a === to && b === from);
}
export function associationFor(from, to) {
    return ASSOCIATIONS.find(entry => matches(entry.pair, from, to));
}
function isLit(progress, id) {
    return progress.discoveries.includes(id) || catalog.some(node => node.id === id && node.lit);
}
/** A formed mind has a thread to each parent. Its parents can still be linked directly. */
function alreadyLinked(progress, from, to) {
    return LINKS.some(pair => matches(pair, from, to))
        || progress.connections.some(pair => matches(pair, from, to))
        || RECIPES.some(recipe => progress.emergences.includes(recipe.to)
            && recipe.from.some(parent => matches([parent, recipe.to], from, to)));
}
export function resolveConnection(progress, from, to, state) {
    if (!to || from === to || !state.targetShown || state.emerging || !isLit(progress, from) || !isLit(progress, to)) {
        return { kind: 'retract' };
    }
    const recipe = RECIPES.find(entry => matches(entry.from, from, to));
    // The v1 demo's two-parent recipe for home was locked; v2 opens it via a star bud.
    if (recipe && recipe.to !== 'home' && !isLit(progress, recipe.to) && !catalog.find(node => node.id === recipe.to)?.sealed) {
        // The animation commits the discovery when the drop crystallises.
        return { kind: 'emerge', recipe };
    }
    if (alreadyLinked(progress, from, to))
        return { kind: 'pulse' };
    const next = { ...progress, connections: [...progress.connections, [from, to]] };
    return { kind: 'connect', progress: next, association: associationFor(from, to) };
}
