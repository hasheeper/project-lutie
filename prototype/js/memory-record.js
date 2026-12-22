import { BODY_CUES, activeExpression } from './runtime/game/providers.js';

const speakers = new Set(['inner', 'yuma', 'lutie', 'npc']);

export function formatBeatText(text, { cycle, where, hydCap }) {
  return text.replace('{cycle}', String(cycle).padStart(2, '0'))
    .replace('{room}', where.replace(/^\d+\s*/, ''))
    .replaceAll('{cap}', hydCap);
}

// Persist only what the AVG renderer needs. Choices and their effects never enter the recording.
function presentation(beat) {
  const { speaker, text, expression, body, glow, pulse, glassTouch, decision } = beat;
  const touch = typeof glassTouch === 'boolean' ? glassTouch : typeof glassTouch?.active === 'boolean'
    ? { active: glassTouch.active, ...(Number.isFinite(glassTouch.press) ? { press: glassTouch.press } : {}) }
    : undefined;
  return { speaker, text, ...(beat.name && {name: beat.name}), ...(beat.silhouette && {silhouette: beat.silhouette}),
    ...(expression && { expression }),
    ...(BODY_CUES.includes(body) ? { body } : {}),
    ...(typeof glow === 'string' ? { glow } : {}),
    ...(pulse === true ? { pulse } : {}),
    ...(touch !== undefined ? { glassTouch: touch } : {}),
    ...(decision === true ? { decision } : {}),
  };
}

const decisionBeat = text => ({ speaker: 'inner', text, decision: true });

// V3 recordings made before decision positions existed all used the same three-beat opening.
export function replayBeats(record) {
  const decisions = record.decisions ?? (record.choice ? [{ afterBeat: 2, ...record.choice }] : []);
  const byBeat = new Map(decisions.map(d => [d.afterBeat, d.label]));
  return record.beats.flatMap((beat, index) => byBeat.has(index)
    ? [beat, decisionBeat(byBeat.get(index))] : [beat]);
}

export function captureMemory(run) {
  const { script, choice } = run.turn;
  const fork = script.beats.findIndex(beat => beat.choices);
  const selected = script.beats[fork].choices[choice];
  const context = { cycle: run.cycle, where: script.where, hydCap: run.vitals.hydCap };
  const beats = replayBeats({ beats: [...script.beats, ...selected.then, ...script.close],
    decisions: run.turn.decisions ?? [{ afterBeat: fork, label: selected.label }] });
  return { where: script.where, beats: beats.map(beat => ({ ...presentation(beat), text: formatBeatText(beat.text, context) })) };
}

function validBeat(beat) {
  return beat && typeof beat.text === 'string' && speakers.has(beat.speaker) &&
    (beat.expression === undefined || !!activeExpression(beat.expression));
}

export function readMemory(entry, run, place) {
  const { replay } = entry;
  if (typeof replay?.where === 'string' && Array.isArray(replay.beats) && replay.beats.length && replay.beats.every(validBeat)) {
    return { slice: entry.slice, room: entry.room, where: replay.where, beats: replayBeats(replay).map(presentation) };
  }
  const log = run.history.findLast(log => log.slice === entry.slice && log.room === entry.room && log.quote === entry.quote
    && log.outing?.dest === entry.outing?.dest && log.outing?.mode === entry.outing?.mode);
  const beats = [];
  if (log?.choice) beats.push(decisionBeat(log.choice));
  if (entry.quote) beats.push({ speaker: 'lutie', expression: 'calm', text: entry.quote });
  return beats.length ? { slice: entry.slice, room: entry.room, where: place, beats, excerpt: true } : null;
}
