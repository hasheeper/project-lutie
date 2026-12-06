import type { SystemHost } from './host';

// One for each page, drawn for the 40-unit box of a bubble icon.
export const PAGE_MARK = [
  '<path d="M7 20.5 C9.4 20.5 9.8 14 12.2 14 S15 27.5 17.4 27.5 S20.2 9.5 22.6 9.5 S25.4 25 27.8 25 S30.4 20.5 33 20.5"/>',
  '<path d="M6.5 20 Q20 7.6 33.5 20 Q20 32.4 6.5 20 Z"/><circle cx="20" cy="20" r="4.7"/><path d="M17.6 18.2 a3 3 0 0 1 1.9 -1.3"/>',
  '<path d="M10.5 13.5 H29.5 M10.5 20 H24.5 M10.5 26.5 H19.5"/><path class="fill" d="M28.4 22.4 q.6 3.5 4.1 4.1 q-3.5 .6 -4.1 4.1 q-.6 -3.5 -4.1 -4.1 q3.5 -.6 4.1 -4.1 Z"/>',
  '<path d="M20 7 L29 18.6 L20 33 L11 18.6 Z M11 18.6 H29 M20 7 L16.6 18.6 L20 33 M20 7 L23.4 18.6 L20 33"/>',
];

// One for each row, in a 24-unit box.
export const MARK = {
  speaker: 'M4 9.6h3.2L11.4 6v12l-4.2-3.6H4z M14.8 9.2q2.3 2.8 0 5.6 M17.4 6.8q4.3 5.2 0 10.4',
  waves: 'M3.6 9.4q2.8-2.6 5.6 0t5.6 0t5.6 0 M3.6 14.6q2.8-2.6 5.6 0t5.6 0t5.6 0',
  voice: 'M12 4a2.6 2.6 0 0 1 2.6 2.6v4.6a2.6 2.6 0 0 1-5.2 0V6.6A2.6 2.6 0 0 1 12 4z M7 11.2a5 5 0 0 0 10 0 M12 16.2V20',
  pulse: 'M3 12.4h4.2l1.9-4.8 3.1 9.4 2.5-6.6 1.2 2H21',
  pane: 'M5.4 6.6q6.6-2.2 13.2 0v10.8q-6.6 2.2-13.2 0z M9 9.4q-1.2 2.6 0 5.2',
  caustic: 'M4 8q4-3.2 8 0t8 0 M4 16q4-3.2 8 0t8 0 M8 12q2-1.6 4 0t4 0',
  motes: 'M7 9.4a1.4 1.4 0 1 0 .01 0z M15.6 6.4a.9.9 0 1 0 .01 0z M16.6 13.4a1.7 1.7 0 1 0 .01 0z M9.6 16.6a.9.9 0 1 0 .01 0z',
  depth: 'M12 4.4l7.6 3.8L12 12 4.4 8.2z M4.4 12.2 12 16l7.6-3.8 M4.4 16 12 19.8l7.6-3.8',
  screen: 'M4.6 6.2q7.4-1.2 14.8 0v9.6q-7.4 1.2-14.8 0z M9 20h6 M12 16.6V20',
  leaf: 'M6 18C6 10 11 5.6 19 5.6 19 13.6 14.5 18 6 18z M6 18l7.2-7.2',
  raster: 'M5 7.4h14 M5 12h14 M5 16.6h9',
  pace: 'M4 12h2.6 M9 12h3.2 M14.6 12H20 M17.2 9l3 3-3 3',
  clock: 'M12 4a8 8 0 1 0 .01 0z M12 8v4.4l3 1.8',
  globe: 'M12 3.6a8.4 8.4 0 1 0 .01 0z M3.6 12h16.8 M12 3.6q-4.6 8.4 0 16.8 M12 3.6q4.6 8.4 0 16.8',
  size: 'M4.6 18l4.6-11.4L13.8 18 M6.2 14h6 M15 18l2.5-6.2L20 18 M15.8 16h3.4',
  drop: 'M12 3.8C12 3.8 6.2 11 6.2 14.6a5.8 5.8 0 0 0 11.6 0C17.8 11 12 3.8 12 3.8z M9.4 14.8a2.8 2.8 0 0 0 2 2.6',
  crystal: 'M12 3.6l5.6 6.6L12 20.4 6.4 10.2z M6.4 10.2h11.2 M12 3.6l-2 6.6 2 10.2 2-10.2z',
};

interface RowLabel {
  zh: string;
  mark: keyof typeof MARK;
}

export interface LevelRow extends RowLabel {
  kind: 'level';
  track: number;
  value: number;
  read?: (value: number) => [string | number, string];
  apply?: (value: number) => void;
}

export interface ChoiceRow extends RowLabel {
  kind: 'choice';
  options: string[];
  value: number;
  apply?: (value: number) => void;
}

type Row = LevelRow | ChoiceRow | (RowLabel & { kind: 'record' | 'restart' });

interface Page {
  zh: string;
  en: string;
  sections: { zh: string; en: string; rows: Row[] }[];
}

export function settingsPages(host: SystemHost): Page[] {
  const { stage, store, run } = host;
  return [
    {
      zh: '音频', en: 'AUDIO',
      sections: [
        { zh: '音量', en: 'VOLUME', rows: [
          { kind: 'level', zh: '主音量', mark: 'speaker', track: 0, value: 0.8 },
          { kind: 'level', zh: '环境水声', mark: 'waves', track: 1, value: 0.6 },
          { kind: 'level', zh: '语音音量', mark: 'voice', track: 2, value: 0.7 },
        ] },
        { zh: '聆听', en: 'LISTENING', rows: [
          { kind: 'choice', zh: '心跳回声', mark: 'pulse', options: ['开启', '关闭'], value: 0 },
          { kind: 'choice', zh: '隔窗听感', mark: 'pane', options: ['柔和', '拟真'], value: 0 },
        ] },
      ],
    },
    {
      zh: '显示', en: 'DISPLAY',
      sections: [
        // Each of these is as designed at its starting value, and can be watched changing in the room beside the sheet.
        { zh: '光与水', en: 'LIGHT & WATER', rows: [
          { kind: 'level', zh: '水面焦散', mark: 'caustic', track: 0, value: 0.7, apply: (v) => stage.style.setProperty('--fx-caustics', (v / 0.7).toFixed(3)) },
          { kind: 'level', zh: '浮游微粒', mark: 'motes', track: 1, value: 1, apply: (v) => stage.style.setProperty('--fx-motes', v.toFixed(3)) },
          { kind: 'level', zh: '镜头视差', mark: 'depth', track: 2, value: 0.5, apply: (v) => store.set('parallax', v / 0.5) },
        ] },
        { zh: '画面', en: 'GRAPHICS', rows: [
          { kind: 'choice', zh: '画面模式', mark: 'screen', options: ['全屏', '窗口'], value: 1 },
          { kind: 'choice', zh: '感官滤镜', mark: 'leaf', options: ['柔和', '拟真'], value: 0 },
          { kind: 'choice', zh: '扫描光栅', mark: 'raster', options: ['开启', '关闭'], value: 0, apply: (i) => { stage.dataset.raster = i ? 'off' : 'on'; } },
        ] },
      ],
    },
    {
      zh: '文本', en: 'TEXT',
      sections: [
        { zh: '对话', en: 'DIALOGUE', rows: [
          { kind: 'level', zh: '文字速度', mark: 'pace', track: 0, value: 0.5, apply: (v) => store.set('pace', Math.pow(2, 1 - v * 2)) },
          { kind: 'level', zh: '停留时长', mark: 'clock', track: 1, value: 0.4, read: (v) => [(1 + v * 5).toFixed(1), 'S'] },
        ] },
        { zh: '语言', en: 'LANGUAGE', rows: [
          { kind: 'choice', zh: '语言', mark: 'globe', options: ['中文', 'EN'], value: 0 },
          { kind: 'choice', zh: '字号', mark: 'size', options: ['标准', '放大'], value: 0 },
        ] },
      ],
    },
    {
      zh: '存档', en: 'SAVE',
      sections: [
        { zh: '记忆晶核', en: 'MEMORY CORE', rows: [
          { kind: 'choice', zh: '自动记录', mark: 'drop', options: ['开启', '关闭'],
            get value() { return run.autoRecord ? 0 : 1; },
            apply: i => run.setAutoRecord(i === 0) },
          { kind: 'level', zh: '记录间隔', mark: 'clock', track: 1, value: 0.2, read: (v) => [Math.round(5 + v * 25), 'MIN'] },
        ] },
        { zh: '当前记录', en: 'LAST WRITTEN', rows: [
          { kind: 'record', zh: '观测进度', mark: 'crystal' },
          { kind: 'restart', zh: '本轮观测', mark: 'clock' },
        ] },
      ],
    },
  ];
}
