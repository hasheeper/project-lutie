import { ref } from 'vue';
import type { Settings } from '../../browser/preferences';
import type { SystemHost } from './host';

// One for each page, drawn for the 40-unit box of a bubble icon.
export const PAGE_MARK = [
  '<path d="M6 16.5h6l7-6v19l-7-6H6z M24.5 15q4 5 0 10 M29 10.5q7.5 9.5 0 19"/>',
  '<path d="M6.5 20 Q20 7.6 33.5 20 Q20 32.4 6.5 20 Z"/><circle cx="20" cy="20" r="4.7"/><path d="M17.6 18.2 a3 3 0 0 1 1.9 -1.3"/>',
  '<path d="M10.5 13.5 H29.5 M10.5 20 H24.5 M10.5 26.5 H19.5"/><path class="fill" d="M28.4 22.4 q.6 3.5 4.1 4.1 q-3.5 .6 -4.1 4.1 q-.6 -3.5 -4.1 -4.1 q3.5 -.6 4.1 -4.1 Z"/>',
  '<path d="M20 7 L29 18.6 L20 33 L11 18.6 Z M11 18.6 H29 M20 7 L16.6 18.6 L20 33 M20 7 L23.4 18.6 L20 33"/>',
  '<ellipse cx="20" cy="20" rx="14" ry="7" transform="rotate(-35 20 20)"/><circle cx="20" cy="20" r="3"/><circle cx="30" cy="12" r="2"/>',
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
  apply?: (value: number) => boolean | void | Promise<boolean | void>;
}

export interface ChoiceRow extends RowLabel {
  kind: 'choice';
  options: string[];
  value: number;
  apply?: (value: number) => boolean | void | Promise<boolean | void>;
}

type Row = LevelRow | ChoiceRow;
type SettingKey<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];
interface Page { zh: string; en: string; sections: { zh: string; en: string; rows: Row[] }[] }
export function settingsPages(host: SystemHost) {
  const { records } = host;
  const fullscreen = ref(Number(!!document.fullscreenElement));
  function syncFullscreen() {
    fullscreen.value = Number(!!document.fullscreenElement);
    if (records.settings.fullscreen !== !!fullscreen.value) records.setSetting('fullscreen',!!fullscreen.value);
  }
  async function setFullscreen(on: boolean) {
    try {
      if (on) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch { host.notify('浏览器未允许切换全屏'); }
    syncFullscreen();
    return !!fullscreen.value === on;
  }
  // Browsers require a fresh user gesture after navigation before fullscreen can resume.
  function resumeFullscreen(event: Event) {
    if (!event.isTrusted || !records.settings.fullscreen || document.fullscreenElement) return;
    void setFullscreen(true);
  }
  const setting = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    const ok = records.setSetting(key,value);
    if (ok) host.applySettings();
    return ok;
  };
  function level(zh: string, mark: LevelRow['mark'], key: SettingKey<number>, track: number,
      read?: LevelRow['read']): LevelRow {
    return { kind:'level', zh, mark, track, value:records.settings[key], apply:v => setting(key,v),
      read };
  }
  function toggle(zh: string, mark: ChoiceRow['mark'], key: SettingKey<boolean>,
      options: string[], inverted = false): ChoiceRow {
    return { kind:'choice', zh, mark, options, value:Number(records.settings[key] !== inverted),
      apply:i => setting(key, Boolean(i) !== inverted) };
  }
  const volume: LevelRow['read'] = v => [v === 0 ? '静音' : v < 0.34 ? '轻' : v < 0.67 ? '适中' : '饱满', ''];
  const pages: Page[] = [
    { zh:'音频', en:'AUDIO', sections:[
      { zh:'混音', en:'MIX', rows:[
        level('总音量','speaker','audioMaster',0,volume), level('音乐','waves','audioBgm',1,volume),
        level('环境','drop','audioAmbience',2,volume), level('音效','pulse','audioSfx',3,volume),
        level('露缇短音','voice','audioVoice',4,volume)] },
      { zh:'隔窗声场', en:'ACOUSTICS', rows:[
        toggle('心跳回响','pulse','heartbeatEcho',['关闭','开启']),
        toggle('隔窗听感','pane','paneFilterVivid',['柔和','拟真'])] }] },
    { zh:'显示', en:'DISPLAY', sections:[
      { zh:'光与水', en:'LIGHT & WATER', rows:[
        level('水面焦散','caustic','caustics',0), level('浮游微粒','motes','motes',1), level('镜头视差','depth','parallax',2)] },
      { zh:'画面', en:'GRAPHICS', rows:[
        { kind:'choice', zh:'画面模式', mark:'screen', options:['窗口','全屏'], get value(){return fullscreen.value;},
          apply:i => setFullscreen(!!i) },
        toggle('感官滤镜','leaf','vivid',['柔和','拟真']), toggle('扫描光栅','raster','raster',['开启','关闭'],true),
        toggle('动效减弱','waves','reducedMotion',['跟随','开启'])] }] },
    { zh:'文本', en:'TEXT', sections:[{zh:'对话与演出',en:'DIALOGUE',rows:[
      level('文字速度','pace','pace',0), toggle('自动推进','pace','autoAdvance',['关闭','开启']),
      level('停留时长','clock','dwell',1,v => [(1+v*5).toFixed(1),'S']), toggle('界面字号','size','largeFont',['标准','放大']),
      toggle('季度过场','clock','shortSeason',['完整','精简'])] }] },
    { zh:'存档', en:'SAVE', sections:[{zh:'记录方式', en:'RECORDING', rows:[
      {kind:'choice',zh:'自动记录',mark:'drop',options:['开启','关闭'],value:host.run.autoRecord ? 0 : 1,
        apply:i=>host.inTitleMenu() && !host.legacy ? records.setSetting('autoRecord',i===0) : host.run.setAutoRecord(i===0)}]}] },
    { zh:'AI 接入', en:'AI', sections:[] },
  ];
  return { pages, syncFullscreen, resumeFullscreen };
}
