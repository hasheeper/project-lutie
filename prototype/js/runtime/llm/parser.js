import { LlmError, requestModel } from "./providers.js";
import { cleanModelText } from "./codec.js";
export * from "./codec.js";
export async function runWithFormatRepair(config, initial, parse, format, signal) {
    const diagnostic = { initial, repairTrace: [] };
    const repairRole = config.slots.fast.providerId ? 'fast' : initial.role;
    let call = initial;
    for (;;) {
        signal?.throwIfAborted();
        const { text, warnings } = cleanModelText(call.raw, config.regexRules);
        call.cleaned = text;
        call.warnings = warnings;
        try {
            return { value: parse(text), diagnostic };
        }
        catch (e) {
            if (!(e instanceof SyntaxError))
                throw e;
            call.failure = e.message;
            if (diagnostic.repairTrace.length === 2) {
                const error = new LlmError('parse', e.message, call);
                error.diagnostic = diagnostic;
                throw error;
            }
        }
        try {
            const source = initial.cleaned?.trim() ? initial.cleaned : initial.raw;
            const attempt = diagnostic.repairTrace.length;
            const system = [
                '你是格式修复助手，仅修复所给文本的输出格式，保留核心语义与信息，但必须严格改写为下方目标约定的 XML 标签与合法 JSON 字段。',
                '只输出合规的目标 XML 区块，严禁保留 Markdown 标题/加粗列表，严禁输出解释或多余文字。',
                '目标格式约定：',
                format,
            ].join('\n');
            const user = attempt === 0
                ? '待修复原文：\n' + source + '\n\n解析失败原因：' + call.failure + '\n请直接输出符合目标格式约定的最终 XML 区块。'
                : '待修复原文：\n' + source + '\n\n你上一次修复的输出：\n' + (call.cleaned?.trim() ? call.cleaned : call.raw) +
                    '\n\n依然解析失败：' + call.failure + '\n请严格按目标格式约定补齐缺失的 XML 标签与英文 JSON 键名，只输出最终区块。';
            call = await requestModel(config, repairRole, { system, user }, signal);
            diagnostic.repairTrace.push(call);
        }
        catch (error) {
            if (error instanceof LlmError) {
                diagnostic.repairTrace.push(error.diagnostic.initial);
                error.diagnostic = diagnostic;
            }
            throw error;
        }
    }
}
