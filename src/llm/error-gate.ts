import type { DiagnosticRecord } from './providers.ts';
export type { DiagnosticRecord } from './providers.ts';

type Action = 'retry' | 'settings' | 'abandon' | 'default';
type RecoveryOptions = { lane?: string; word?: boolean; onBeforeOpenSettings?(): void | Promise<void> };
type DebugState = { lane?: string; diagnostic: DiagnosticRecord; requestId: number; input: string; canRetry: boolean };
type GateHost = {
  epoch(): number;
  choose(signal: AbortSignal, options: RecoveryOptions): Promise<Action | null>;
  openSettings(): void | Promise<void>;
  closeSettings(): void;
};

export function createErrorGate(host: GateHost) {
  const listeners = new Set<() => void>();
  let state: DebugState | null = null;
  let active: AbortController | null = null;
  let leaveSettings: ((action: 'retry' | 'back' | null) => void) | null = null;
  function publish(next: DebugState | null) {
    state = next;
    for (const fn of listeners) fn();
  }
  function reset() {
    active?.abort();
    active = null;
    publish(null);
  }
  function settingsClosed() { leaveSettings?.('back'); }
  const debugBridge = {
    read: () => state,
    subscribe(fn: () => void) { listeners.add(fn); return () => listeners.delete(fn); },
    retryAfterSave() {
      if (!leaveSettings || !state?.canRetry) return false;
      leaveSettings('retry');
      host.closeSettings();
      return true;
    },
  };
  return {
    debugBridge, reset,
    get pending() { return !!active; },
    settingsClosed,
    record(diagnostic: DiagnosticRecord, requestId: number, input: string, lane?: string) {
      if (!active) publish({ diagnostic, requestId, input, lane, canRetry: false });
    },
    async recover(diagnostic: DiagnosticRecord, requestId: number, input: string, epoch: number, signal: AbortSignal, options: RecoveryOptions = {}) {
      if (signal.aborted || epoch !== host.epoch()) return null;
      if (options.word && active) return null;
      active?.abort();
      const controller = new AbortController();
      active = controller;
      const cancel = () => controller.abort();
      signal.addEventListener('abort', cancel, { once: true });
      const stopWaiting = () => leaveSettings?.(null);
      controller.signal.addEventListener('abort', stopWaiting, { once: true });
      const live = () => !controller.signal.aborted && epoch === host.epoch();
      const record = { lane:options.lane, diagnostic, requestId, input, canRetry: false };
      try {
        while (live()) {
          publish(record);
          const action = await host.choose(controller.signal,options);
          if (!live() || action === null) return null;
          if (action !== 'settings') return action;
          const choice = new Promise<'retry' | 'back' | null>(resolve => {
            leaveSettings = value => { leaveSettings = null; resolve(value); };
          });
          publish({ ...record, canRetry: true });
          try { await options.onBeforeOpenSettings?.(); if (live()) await host.openSettings(); }
          catch { if (active === controller) settingsClosed(); }
          const selected = await choice;
          if (!live() || selected === null) return null;
          if (selected === 'retry') return 'retry';
        }
        return null;
      } finally {
        signal.removeEventListener('abort', cancel);
        controller.signal.removeEventListener('abort', stopWaiting);
        if (active === controller) {
          active = null;
          leaveSettings = null;
          publish(record);
        }
      }
    },
  };
}
export type LlmDebugBridge = ReturnType<typeof createErrorGate>['debugBridge'];

