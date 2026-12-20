import { sceneVoice } from "../game/cognitive-tier.js";
import { hasObservationGlass, scenePlace } from "../game/scenes-v3.js";
import { scenePerformance, writerText, compileEndingContext, compileWhisperContext, compileWordContext, compileRoomSceneContext } from "./context.js";
import { parseReviewWord, parseWriterTurn, parseWhisper, runWithFormatRepair, WATERS, WHISPER_GLOWS } from "./parser.js";
import { buildOpeningAnchor, buildTurnAnchor } from "./preset.js";
import { beatFormat, performanceMatrix, budDirection, endingDirection, reunionDirection, reviewDirection, whisperPrompt, roomPrompt } from "./prompts.js";
import { personaText } from "./persona-tiers.js";
import habitat from './habitat.generated.json' with { type: 'json' };
import { requestModel } from "./providers.js";
import { queryHint, verification, verificationInstruction, writerQuestion } from "../hosted/state-vfs.js";
import { openingQuery, recallFor, searchHistory } from "./recall.js";
async function localDraft(config, run, input, cue, system, messages, role, signal) {
    const mode = role === 'fast' ? 'direct' : 'planning';
    const attach = (rows, hint) => {
        const last = messages.at(-1);
        const data = rows.length ? '与此刻相连的旧事（备查）\n' + rows.map(row => row.text).join('\n') : '';
        return { ...last, content: [last.content, data, hint].filter(Boolean).join('\n\n') };
    };
    const request = (last) => ({ system, messages: [...messages.slice(0, -1), last] });
    const view = request(attach(recallFor(run, input, cue).slice(0, 2), queryHint(mode)));
    const first = await requestModel(config, role, view, signal);
    const question = writerQuestion(first.raw, mode);
    if (!question)
        return first;
    const candidates = searchHistory(run, question + ' ' + input, [], [], [], true);
    const checked = await requestModel(config, 'gm', { system: verificationInstruction, user: JSON.stringify({
            question, writerView: view, candidates: candidates.map(({ text }, i) => ({ number: i + 1, text })),
        }) }, signal);
    signal?.throwIfAborted();
    const { sources, note } = verification(checked.raw, candidates.length);
    const last = attach(sources.map(i => candidates[i - 1]), note + ' 直接交付正文。');
    const draft = await requestModel(config, role, request(last), signal);
    writerQuestion(draft.raw);
    return draft;
}
const whisperCue = '表演可另附 <lutie_cue>{"expr":"curious","glow":"steady","water":"none","glass":false}</lutie_cue>，可选 body。' +
    'glow 可用 ' + WHISPER_GLOWS.join('/') + '；water 可用 ' + WATERS.join('/') + '。';
export async function requestWhisperReply(config, run, place, input, signal) {
    const context = compileWhisperContext(run, place, input);
    const persona = personaText(run, true);
    const whisperFormat = '<lutie>只放露缇说的话</lutie>。' + whisperCue;
    const system = [whisperPrompt(run.cycle, config.stylePrompt, true, run.turn?.voice ?? sceneVoice(run)), persona.description,
        ...habitat.after.map(note => writerText(run, note)), whisperFormat].join('\n\n');
    const initial = await localDraft(config, run, input, 'free', system, [{ role: 'user', content: JSON.stringify({ 此刻: context, Yuma: input }) }], 'fast', signal);
    const { value: reply, diagnostic } = await runWithFormatRepair(config, initial, parseWhisper, whisperFormat, signal);
    return { reply, diagnostic };
}
export async function requestReviewWord(config, run, nodeId, signal) {
    const format = '<review_word>一行短词</review_word>';
    const initial = await requestModel(config, 'fast', {
        system: [reviewDirection, config.stylePrompt, format].filter(Boolean).join('\n'),
        user: JSON.stringify(compileWordContext(run, [nodeId])),
    }, signal);
    return runWithFormatRepair(config, initial, parseReviewWord, format, signal);
}
const sceneFormat = beatFormat + '互动时最后附 <choices>[{"label":"回应","hint":"提示","tendency":"gentle|guide|bold"}]</choices>（tendency 只标对露缇心绪的力度：gentle 放缓安抚、guide 平常推进、bold 带点刺激或活气）。';
export function serializeBeatsXml(beats, visible = (s) => s) {
    const blocks = beats.map(beat => {
        const glass = typeof beat.glassTouch === 'object' ? beat.glassTouch.active : beat.glassTouch;
        const beatAttrs = [
            'speaker="' + beat.speaker + '"',
            ...(beat.name ? ['name="' + visible(beat.name) + '"'] : []),
            ...(beat.silhouette ? ['silhouette="' + beat.silhouette + '"'] : []),
        ].join(' ');
        const cueAttrs = [
            ...(beat.expression ? ['expr="' + beat.expression + '"'] : []),
            ...(beat.body ? ['body="' + beat.body + '"'] : []),
            ...(beat.glow ? ['glow="' + beat.glow + '"'] : []),
            ...(beat.pulse !== undefined ? ['pulse="' + beat.pulse + '"'] : []),
            ...(glass !== undefined ? ['glass="' + glass + '"'] : []),
        ].join(' ');
        return '<beat ' + beatAttrs + '>\n<text>' + visible(beat.text) + '</text>\n<lutie_cue' + (cueAttrs ? ' ' + cueAttrs : '') + '/>\n</beat>';
    });
    const lastChoices = beats.at(-1)?.choices;
    if (lastChoices?.length) {
        blocks.push('<choices>' + JSON.stringify(lastChoices.map(c => ({
            label: visible(c.label), hint: visible(c.hint), ...(c.tendency && { tendency: c.tendency }),
        }))) + '</choices>');
    }
    return blocks.join('\n');
}
function direction(config, run, stage) {
    const special = run.turn?.special?.kind;
    const place = scenePlace(run);
    const setting = !stage && Object.hasOwn(habitat.places, place) && habitat.places[place];
    return [roomPrompt(run.cycle, config.stylePrompt, personaText(run)).replace(performanceMatrix, scenePerformance(run)),
        setting && writerText(run, setting),
        special === 'bud' && budDirection, special === 'reunion' && reunionDirection, stage && endingDirection,
        stage && writerText(run, stage.toneGuardrail),
        ...habitat.after.map(note => writerText(run, note))].filter(Boolean).join('\n\n');
}
async function opening(config, run, system, context, id, where, anchor, signal, allowGlass = true) {
    const format = sceneFormat + ' 开场必须留下选项。';
    const user = JSON.stringify(context) + '\n\n' + anchor;
    const initial = await localDraft(config, run, openingQuery(run), 'opening', system + '\n\n' + format, [{ role: 'user', content: user }], 'writer', signal);
    const { value, diagnostic } = await runWithFormatRepair(config, initial, t => parseWriterTurn(t, true, false, allowGlass), format, signal);
    if (value.kind !== 'continue')
        throw new Error('缺少开场选项');
    return { value: { id, where, beats: value.beats }, diagnostic };
}
const briefFieldText = (context, field) => {
    const brief = context && typeof context === 'object' && '起手' in context ? context.起手 : undefined;
    return brief && typeof brief === 'object' && field in brief && typeof brief[field] === 'string' &&
        (brief[field]).trim() ? (brief[field]).trim() : undefined;
};
export function requestSceneOpening(config, run, signal) {
    const context = compileRoomSceneContext(run);
    const anchor = buildOpeningAnchor(briefFieldText(context, 'direction'), run.cycle, run.turn?.voice);
    return opening(config, run, direction(config, run), context, 'room-' + run.turn.target + '-' + run.slice, context.地点, anchor, signal, hasObservationGlass(run));
}
export function requestEndingOpening(config, state, stage, signal) {
    const context = compileEndingContext(state, stage);
    const anchor = buildOpeningAnchor(briefFieldText(context, 'direction'), state.run.cycle, state.run.turn?.voice);
    return opening(config, state.run, direction(config, state.run, stage), context, 'ending-' + stage.stageId, stage.title, anchor, signal, context.隔窗);
}
export function requestEndingTurn(config, state, stage, pick, signal) {
    const input = turnInput(state.run, pick);
    return continuation(config, state.run, input, direction(config, state.run, stage), compileEndingContext(state, stage), true, signal);
}
export function requestSceneTurn(config, run, pick, signal) {
    const input = turnInput(run, pick);
    return continuation(config, run, input, direction(config, run), compileRoomSceneContext(run), false, signal);
}
function turnInput(run, pick) {
    if (typeof pick !== 'number')
        return pick;
    const label = run.turn.script.beats.at(-1).choices[pick].label;
    return { kind: 'choice', text: writerText(run, label) };
}
async function continuation(config, run, input, system, context, isEnding, signal) {
    const turn = run.turn, script = turn.script;
    const format = sceneFormat + ' 自然收尾时以 <snapshot>留影原句</snapshot><journal>观察手记</journal> 替代选项。';
    const messages = [{ role: 'user', content: JSON.stringify(context) }];
    const visible = (s) => writerText(run, s);
    let start = 0;
    for (const decision of turn.decisions ?? []) {
        messages.push({ role: 'assistant', content: serializeBeatsXml(script.beats.slice(start, decision.afterBeat + 1), visible) }, { role: 'user', content: writerText(run, decision.label) });
        start = decision.afterBeat + 1;
    }
    const turnIndex = (turn.decisions?.length ?? 0) + 1;
    const briefFocus = briefFieldText(context, 'focus');
    const anchor = buildTurnAnchor({ turnIndex, direction: briefFocus, cycle: run.cycle, voice: run.turn?.voice, isCustomInput: input.kind === 'custom', isEnding });
    messages.push({ role: 'assistant', content: serializeBeatsXml(script.beats.slice(start), visible) }, { role: 'user', content: 'Yuma 此刻的言行意图：<interactive_input>' + input.text + '</interactive_input>\n\n' + anchor });
    const initial = await localDraft(config, run, input.text, input.kind === 'custom' ? 'free' : 'choice', system + '\n\n' + format, messages, 'writer', signal);
    const { value, diagnostic } = await runWithFormatRepair(config, initial, t => parseWriterTurn(t, false, false, hasObservationGlass(run)), format, signal);
    return { value: { ...value, afterBeat: script.beats.length - 1 }, diagnostic };
}
