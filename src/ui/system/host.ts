/** Native observation-chamber services used by the settings panel. */
export interface SystemHost {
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
    setAutoRecord(on: boolean): void;
    reset(): void;
    subscribe(fn: () => void): () => void;
  };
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
