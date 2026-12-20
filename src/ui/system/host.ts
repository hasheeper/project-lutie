import type { GameStore } from '../../browser/store-v3';
import type { LlmDebugBridge } from '../../llm/error-gate';
/** Native observation-chamber services used by the settings panel. */
export interface SystemHost {
  capabilities?: { aiSettings:boolean; manualSaves:boolean };
  stage: HTMLElement;
  store: {
    get(key: 'mode'): string;
    set(key: 'view' | 'mode', value: string): void;
    set(key: 'pace' | 'parallax', value: number): void;
    on(key: 'mode', fn: (mode: string) => void): () => void;
  };
  run: {
    get(): { cycle: number; slice: number };
    readonly savedAt: number | null;
    readonly autoRecord: boolean;
    setAutoRecord(on: boolean): boolean;
    reset(): void;
    subscribe(fn: () => void): () => void;
  };
  records: GameStore;
  hostedFolio?: Awaited<ReturnType<typeof import('../../hosted/bridge-client').connectHosted>>['hostedFolio'];
  openLauncher?(): void;
  llmDebug?: LlmDebugBridge;
  legacy: boolean;
  confirm(options: { title: string; note: string; accept: string; cancel?: string; warning?: boolean }): Promise<boolean>;
  choose(options: { title:string; note:string; actions:{id:string;label:string}[] }): Promise<string|null>;
  restore(fn: () => boolean): boolean;
  notify(text: string): void;
  enterLoaded(): void;
  inTitleMenu(): boolean;
  refreshTitle(): void;
  resolveScene(key: string): { src: string; place: string };
  folioNav: [x: number, y: number, radius: number][];
  mountFolioGlass(): void;
  warmFolioFace(page: number): void;
  showFolioFace(page: number): void;
  validateBackup(text: string): void;
  download(text: string, filename: string): void;
  applySettings(): void;
  nav: [x: number, y: number, radius: number][];
  lobes: { lobes: number[]; span: number; bead: number };
  mountGlass(): void;
  warmFace(page: number): void;
  showFace(page: number): void;
  createLevel(canvas: HTMLCanvasElement, track: number): {
    place(value: number): string;
    valueAt(fraction: number): number;
    setLive(live: boolean): void;
    dispose(): void;
  };
}
