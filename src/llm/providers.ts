import { DEFAULT_TIMEOUT_SEC, validProvider, type Config, type Role } from '../browser/preferences.ts';

export type ErrorKind = 'config' | 'network' | 'timeout' | 'http' | 'empty' | 'parse';
export type CallTrace = {
  role: Role; provider?: string; model?: string; status?: number; elapsedMs: number;
  raw: string; reasoning?: string; cleaned?: string; warnings?: string[]; failure?: string;
};
export type ToolTrace = { name: string; args: Record<string, unknown>; result: unknown };
export type DiagnosticRecord = { initial: CallTrace; repairTrace: CallTrace[]; toolTrace?: ToolTrace[]; auditLog?: string[] };
export class LlmError extends Error {
  kind: ErrorKind;
  diagnostic: DiagnosticRecord;
  constructor(kind: ErrorKind, message: string, trace: CallTrace) {
    super(message);
    this.name = 'LlmError';
    this.kind = kind;
    this.diagnostic = { initial: { ...trace, failure: message }, repairTrace: [] };
  }
}

export type Message = { role: 'user' | 'assistant'; content: string };
export type ModelInput = { system: string } & ({ user: string; messages?: never } | { messages: readonly Message[]; user?: never });
export function resolveSlot(config: Config, role: Role) {
  const binding = config.slots[role];
  const provider = config.providers.find(p => p.id === binding.providerId);
  const trace = { role, elapsedMs: 0, raw: '' };
  if (config.mode !== 'online') throw new LlmError('config', '当前为纯离线模式。', trace);
  if (!provider || !validProvider(provider)) throw new LlmError('config', '请先为此职责绑定有效的供应商。', trace);
  return { provider, model: binding.model.trim() || provider.model.trim(), timeoutSec: binding.timeoutSec ?? DEFAULT_TIMEOUT_SEC[role] };
}

export async function requestModel(config: Config, role: Role, input: ModelInput, signal?: AbortSignal): Promise<CallTrace> {
  if (signal?.aborted) throw new DOMException('已离开本次请求', 'AbortError');
  const { provider, model, timeoutSec } = resolveSlot(config, role);
  const base = provider.baseUrl.trim().replace(/\/+$/, '');
  const gemini = provider.protocol === 'gemini';
  const url = gemini ? base.replace(/\/v1beta$/, '') + '/v1beta/models/' + encodeURIComponent(model.replace(/^models\//, '')) + ':generateContent' : base + '/chat/completions';
  const headers = new Headers({ 'Content-Type': 'application/json' });
  try {
    if (gemini) headers.set('x-goog-api-key', provider.apiKey);
    else headers.set('Authorization', 'Bearer ' + provider.apiKey);
  } catch {
    throw new LlmError('config', '密钥含有请求头无法使用的字符。', { role, provider:provider.name, model, elapsedMs:0, raw:'' });
  }
  const messages = input.messages ?? [{role: 'user', content: input.user}];
  const payload = gemini ? {
    systemInstruction: { parts: [{ text: input.system }] }, contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{text: m.content}] })),
  } : { model, stream: false, messages: [{ role: 'system', content: input.system }, ...messages] };
  const trace: CallTrace = { role, provider: provider.name, model, elapsedMs: 0, raw: '' };
  const start = performance.now();
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  // Browser timers use signed 32-bit milliseconds. Keep unusually long user timeouts intact.
  let timeout: ReturnType<typeof setTimeout>;
  function armTimeout(remaining: number) {
    const interval = Math.min(remaining, 0x7fffffff);
    timeout = setTimeout(() => {
      if (remaining > interval) armTimeout(remaining - interval);
      else controller.abort(new DOMException('请求超时', 'TimeoutError'));
    }, interval);
  }
  armTimeout(timeoutSec * 1000);
  const elapsed = () => { trace.elapsedMs = Math.round(performance.now() - start); };
  try {
    const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload), signal: controller.signal, redirect: 'error' });
    trace.status = response.status;
    trace.raw = await response.text();
    controller.signal.throwIfAborted();
    elapsed();
    if (!response.ok) throw new LlmError('http', '服务返回 HTTP ' + response.status, trace);
    let data;
    try { data = JSON.parse(trace.raw); }
    catch { throw new LlmError('parse', '供应商返回的响应包无法解析。', trace); }
    let text: string | undefined;
    if (gemini) {
      const parts = data?.candidates?.[0]?.content?.parts;
      if (Array.isArray(parts)) {
        const strings = parts.filter(p => typeof p?.text === 'string');
        trace.reasoning = strings.filter(p => p.thought === true).map(p => p.text).join('');
        text = strings.filter(p => p.thought !== true).map(p => p.text).join('');
      }
    } else {
      const message = data?.choices?.[0]?.message;
      trace.reasoning = [message?.reasoning_content, message?.reasoning].filter(v => typeof v === 'string').join('\n');
      text = message?.content;
    }
    if (typeof text !== 'string' || !text.trim()) throw new LlmError('empty', '供应商没有返回正文。', trace);
    trace.raw = text;
    return trace;
  } catch (error) {
    elapsed();
    if (signal?.aborted) throw new DOMException('已离开本次请求', 'AbortError');
    if (controller.signal.aborted) throw new LlmError('timeout', '等待超时，请检查供应商或调整槽位超时。', trace);
    if (error instanceof LlmError) throw error;
    throw new LlmError('network', '网络连接失败，请检查地址、网络与中转站的跨域（CORS）设置。', trace);
  } finally {
    clearTimeout(timeout!);
    signal?.removeEventListener('abort', cancel);
  }
}

