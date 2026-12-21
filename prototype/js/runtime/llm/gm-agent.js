import { compileRunFactSummary } from "../game/chronicle.js";
import { canProposePersona } from "../game/cognitive-tier.js";
import { sceneBeats, sceneSelection } from "../game/scenes-v3.js";
import { compileDirectorContext, sceneRecap } from "./context.js";
import { guardSceneSettlement, guardSeasonSettlement } from "./cognition-guard.js";
import { openingQuery, recallFor } from "./recall.js";
import { runTool } from "./gm-tools.js";
import { isObject, parseEndingArchiveNote, parseSceneBrief, parseSceneSettle, parseSeasonSettlement, parseToolCalls, runWithFormatRepair } from "./parser.js";
import { archiveDirection, endingDirection, endingOpeningDirection, openingDirection, sceneDirection, seasonDirection, stillWaterOpeningDirection, waningDirection, reunionDirection, budDirection } from "./prompts.js";
import { LlmError, requestModel } from "./providers.js";
const toolFormat = '如需查阅星图或留影，输出一个或多个 <tool>{"name":"inspect_stars","args":{"names":["水"]}}</tool>（可用工具：inspect_stars(names[])、trace_links(names[],depth?)、recall_snapshots(query?,slices?)）。信息足够时不要调用工具，直接且仅输出下方要求的最终 XML 区块。';
import { briefFormat, settleFormat, seasonFormat } from "./gm-formats.js";
function stable(value) {
    if (Array.isArray(value))
        return value.map(stable);
    return isObject(value) ? Object.fromEntries(Object.keys(value).sort().map(k => [k, stable(value[k])])) : value;
}
export async function runGmLoop(config, state, direction, format, context, parse, signal, progress) {
    const messages = [{ role: 'user', content: JSON.stringify(context) }], toolTrace = [];
    let previousBatch = '', previousCall = '', submit = false;
    try {
        for (;;) {
            const initial = await requestModel(config, 'gm', { system: [direction, toolFormat, format].join('\n'), messages }, signal);
            const repairFormat = submit || !/<tool\b/i.test(initial.raw) ? format : toolFormat + '\n' + format;
            const { value, diagnostic } = await runWithFormatRepair(config, initial, text => {
                const calls = parseToolCalls(text);
                if (calls.length && submit)
                    throw new SyntaxError('重复查阅后仍未提交结果');
                if (calls.length)
                    return { kind: 'tools', calls };
                return { kind: 'final', output: parse(text) };
            }, repairFormat, signal);
            if (value.kind === 'final')
                return { value: value.output, diagnostic: { ...diagnostic, toolTrace } };
            const batch = JSON.stringify(stable(value.calls)), results = [];
            for (const call of value.calls) {
                const key = JSON.stringify(stable(call));
                if (key === previousCall || batch === previousBatch) {
                    submit = true;
                    break;
                }
                previousCall = key;
                progress?.(({ inspect_stars: '正在辨认星光里的印象', trace_links: '正在循着星线寻找回声', recall_snapshots: '正在翻阅过去的留影' })[call.name] ?? '正在查阅星图');
                const result = runTool(state.run, call.name, call.args);
                toolTrace.push({ ...call, result });
                results.push({ name: call.name, result });
            }
            previousBatch = batch;
            messages.push({ role: 'assistant', content: diagnostic.repairTrace.at(-1)?.cleaned ?? initial.cleaned ?? initial.raw }, { role: 'user', content: JSON.stringify({ results, ...(submit && { instruction: '连续重复同一查阅。现在直接交最终区块。' }) }) });
        }
    }
    catch (error) {
        if (error instanceof LlmError)
            error.diagnostic.toolTrace = toolTrace;
        throw error;
    }
}
export function runSceneOpeningBrief(config, state, signal, progress) {
    const run = state.run;
    const direction = [openingDirection, run.cycle >= 7 && waningDirection,
        run.turn?.special?.kind === 'bud' && budDirection, run.turn?.special?.kind === 'reunion' && reunionDirection].filter(Boolean).join('\n');
    return runGmLoop(config, state, direction, briefFormat, { ...compileDirectorContext(state), 旧事: recallFor(run, openingQuery(run), 'opening').slice(0, 2) }, parseSceneBrief, signal, progress);
}
export async function runSceneSettlement(config, state, signal, progress) {
    const turn = state.run.turn, script = turn.script, picked = sceneSelection(script, turn.choice);
    const result = await runGmLoop(config, state, sceneDirection, settleFormat, { ...compileDirectorContext(state, { settlement: true }),
        对白: sceneBeats(script, picked), 选择: turn.decisions, 留影: picked?.snapshotQuote, 手记: script.journal }, parseSceneSettle, signal, progress);
    const { settlement, auditLog } = guardSceneSettlement(state.run, result.value);
    return { value: settlement, diagnostic: { ...result.diagnostic, auditLog } };
}
export function runEndingOpeningBrief(config, state, stage, signal, progress) {
    const openRule = stage.stageId === 'STILL_WATER' ? stillWaterOpeningDirection : endingOpeningDirection;
    return runGmLoop(config, state, openRule + '\n' + endingDirection + '\n' + stage.toneGuardrail, briefFormat + (stage.isWild ? ' 在 scene_brief 加 wildStyle 字段，按演法填 A、B、C 或 D。' : ''), { ...compileDirectorContext(state, { stage }), 旧事: recallFor(state.run, openingQuery(state.run), 'opening').slice(0, 2) }, parseSceneBrief, signal, progress);
}
export async function runEndingArchiveNote(config, state, stage, signal, progress) {
    const turn = state.run.turn, script = turn.script;
    const branch = sceneSelection(script, turn.choice);
    const format = '最终结果必须且只能输出一个 <scene_settle>...</scene_settle> XML 区块，内部为严格合法的 JSON 对象，保留英文键名 gmNote 及可选 runChronicle（含 headline 与 entries[{index,keywords,story}]，条数随本局实证自然沉淀），严禁输出 Markdown 或解释文字。示例：<scene_settle>{"gmNote":"本次尾声的一条归档批注","runChronicle":{"headline":"一句凝练总纲","entries":[{"index":1,"keywords":["词一","词二"],"story":"一句紧扣实演的小故事"}]}}</scene_settle>';
    progress?.('正在重读最后一页');
    const initial = await requestModel(config, 'gm', { system: [archiveDirection, stage.toneGuardrail, format].join('\n'),
        user: JSON.stringify({ 对白: sceneBeats(script, branch), 选择: turn.decisions, 本局事实摘要: compileRunFactSummary(state, stage) }) }, signal);
    return runWithFormatRepair(config, initial, parseEndingArchiveNote, format, signal);
}
export async function runSeasonProcessing(config, state, signal, progress) {
    // Independent GM calls have no streamed room history. Restore the player's choices for the vote.
    const context = compileDirectorContext(state, { season: true });
    const recap = canProposePersona(state.run) ? sceneRecap(state.run.turn) : undefined;
    const result = await runGmLoop(config, state, seasonDirection, seasonFormat, { ...context, 本场: recap }, parseSeasonSettlement, signal, progress);
    const { settlement, auditLog } = guardSeasonSettlement(state, result.value);
    return { value: settlement, diagnostic: { ...result.diagnostic, auditLog } };
}
