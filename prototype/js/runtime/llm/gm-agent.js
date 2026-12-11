import { sceneBeats } from "../game/scenes-v3.js";
import { compileEndingContext, sceneSetting, compileEventChronicle, compilePhysiologyCue, compileSeasonIncrement, compileStarDirectory, lostWords, gmItemContext } from "./context.js";
import { guardSceneSettlement, guardSeasonSettlement } from "./cognition-guard.js";
import { runTool } from "./gm-tools.js";
import { isObject, parseEndingArchiveNote, parseSceneBrief, parseSceneSettle, parseSeasonSettlement, parseToolCalls, runWithFormatRepair } from "./parser.js";
import { archiveDirection, endingDirection, openingDirection, sceneDirection, seasonDirection, waningDirection, reunionDirection, budDirection } from "./prompts.js";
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
function sceneInput({ run, profile }) {
    const special = run.turn?.special;
    const core = special?.kind === 'reunion' ? profile.cabinet.find(c => c.id === special.coreId) : null;
    return { 年: run.cycle, 切面: run.slice, ...sceneSetting(run), 工况: run.air, 身体: compilePhysiologyCue(run),
        ...(core && { 晶核: core, 当下活锚点: Object.values(run.web.nodes).filter(n => n.alive && core.parentAnchors.includes(n.semanticKey)).map(n => n.name) }),
        信物: gmItemContext(run), 待印证: Object.values(run.web.edges).filter(e => e.status === 'pending').map(e => ({ id: e.id, 星: e.ends.map(id => run.web.nodes[id].name), 创建切面: e.createdSlice })),
        近期焦点: run.snapshots.slice(-3).map(m => m.nodeId), 活星: compileStarDirectory(run), 事件: compileEventChronicle(run, [], 'gm'), 失词: lostWords(run), 备忘: run.nextSeasonMemo };
}
export function runSceneOpeningBrief(config, state, signal, progress) {
    const run = state.run;
    const direction = [openingDirection, run.cycle >= 7 && waningDirection,
        run.turn?.special?.kind === 'bud' && budDirection, run.turn?.special?.kind === 'reunion' && reunionDirection].filter(Boolean).join('\n');
    return runGmLoop(config, state, direction, briefFormat, sceneInput(state), parseSceneBrief, signal, progress);
}
export async function runSceneSettlement(config, state, signal, progress) {
    const turn = state.run.turn, script = turn.script, picked = script.beats.at(-1)?.choices?.[turn.choice];
    const result = await runGmLoop(config, state, sceneDirection, settleFormat, { ...sceneInput(state), 起手: turn.sceneBrief,
        对白: sceneBeats(script, picked), 选择: turn.decisions, 留影: picked?.snapshotQuote, 手记: script.journal }, parseSceneSettle, signal, progress);
    const { settlement, auditLog } = guardSceneSettlement(state.run, result.value);
    return { value: settlement, diagnostic: { ...result.diagnostic, auditLog } };
}
export function runEndingOpeningBrief(config, state, stage, signal, progress) {
    return runGmLoop(config, state, openingDirection + '\n' + endingDirection, briefFormat, compileEndingContext(state, stage), parseSceneBrief, signal, progress);
}
export async function runEndingArchiveNote(config, state, stage, signal, progress) {
    const turn = state.run.turn, script = turn.script;
    const branch = script.beats.at(-1)?.choices?.[turn.choice];
    const format = '最终结果必须且只能输出一个 <scene_settle>...</scene_settle> XML 区块，内部为严格合法的 JSON 对象，保留英文键名 gmNote，严禁输出 Markdown 或解释文字。示例：<scene_settle>{"gmNote":"本次尾声的一条归档批注"}</scene_settle>';
    progress?.('正在重读最后一页');
    const initial = await requestModel(config, 'gm', { system: [archiveDirection, stage.toneGuardrail, format].join('\n'),
        user: JSON.stringify({ 对白: sceneBeats(script, branch), 选择: turn.decisions }) }, signal);
    return runWithFormatRepair(config, initial, parseEndingArchiveNote, format, signal);
}
export async function runSeasonProcessing(config, state, signal, progress) {
    const { run, profile } = state;
    const result = await runGmLoop(config, state, seasonDirection, seasonFormat, { ...sceneInput(state), 增量: compileSeasonIncrement(run),
        酝酿池: run.brewingPool ?? [], 星蕾: run.web.buds, 摇篮: run.cradle.map(slot => ({ ...slot, 晶核: profile.cabinet.find(c => c.id === slot.coreId) })) }, parseSeasonSettlement, signal, progress);
    const { settlement, auditLog } = guardSeasonSettlement(state, result.value);
    return { value: settlement, diagnostic: { ...result.diagnostic, auditLog } };
}
