import { ref } from 'vue';
import type { Settings } from '../../browser/preferences';
import type { SystemHost } from './host';

// One for each page, drawn for the 24-unit box of a bubble icon — Vector-slimmed MingCute Line (Apache-2.0).
export const PAGE_MARK = [
  // volume-line (音频)
  '<defs><path id="mcs0p" d="M6.678 16.005L6.628 16H4c-.645-.024-1.244-.307-1.624-.838A2.1 2.1 0 0 1 2 14v-4c.021-.569.239-1.103.667-1.487C3.039 8.18 3.506 8.018 4 8h2.628c.135-.029-.033.025.094-.03l6.697-4.784c.322-.198.691-.254 1.039-.075c.347.179.516.512.542.889v16c-.019.284-.105.534-.319.732c-.362.337-.859.33-1.262.082L6.722 16.03Zm-2.672-5.999v3.988c.888.033 1.786-.025 2.674.006a2.2 2.2 0 0 1 1.162.373L13 18.057V5.943L7.842 9.627A2.2 2.2 0 0 1 6.68 10c-.888.031-1.786-.027-2.674.006m14.031-2.21c-.234-.84.695-1.568 1.454-1.139c.352.198.83.773 1.074 1.098a7.03 7.03 0 0 1 .366 7.962c-.281.456-.981 1.368-1.44 1.626a1 1 0 0 1-.501.129a1.01 1.01 0 0 1-.953-1.268c.123-.443.636-.781.919-1.147a5 5 0 0 0 .95-2.094a5.03 5.03 0 0 0-.686-3.645a5 5 0 0 0-.561-.724c-.239-.257-.524-.444-.622-.798m-2.006 2.214a1 1 0 0 1 .11-.757c.347-.584 1.099-.616 1.575-.187c1.422 1.279 1.694 3.556.621 5.137c-.257.378-.604.865-1.066.995c-.727.205-1.426-.476-1.24-1.208c.079-.312.294-.465.492-.698a2 2 0 0 0 .453-1.584a2 2 0 0 0-.453-1.001c-.198-.233-.413-.386-.492-.697"/><mask id="mcs0m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><use href="#mcs0p" fill="#fff" stroke="#000" stroke-width="0.68" stroke-linejoin="round" stroke-linecap="round"/></mask></defs><use class="mc-sheath" href="#mcs0p"/><use class="mc-core" href="#mcs0p" mask="url(#mcs0m)"/>',
  // eye-2-line (显示)
  '<defs><path id="mcs1p" d="M12.485 9.036c.618.1 1.196.398 1.638.841c2.047 2.046.245 5.55-2.608 5.087a3 3 0 0 1-1.638-.841c-2.047-2.046-.245-5.55 2.608-5.087m-.649 1.98c-1.286.211-.967 2.18.328 1.968c1.286-.211.967-2.18-.328-1.968m.915-5.986c2.861.228 5.585 1.746 7.529 3.82c.739.788 1.726 2.006 1.726 3.15c0 1.266-1.269 2.724-2.121 3.551c-2.457 2.387-5.917 3.876-9.371 3.332a11 11 0 0 1-3.333-1.12c-1.778-.92-3.65-2.437-4.666-4.191c-.274-.472-.521-1.014-.521-1.572c0-1.144.987-2.362 1.726-3.15c2.286-2.439 5.641-4.091 9.031-3.82m-1.343 1.995c-1.157.092-2.28.457-3.307.989c-1.436.743-3.031 1.997-3.854 3.417c-.085.147-.241.385-.241.569s.156.422.241.569c.415.716 1.007 1.337 1.623 1.882c2.152 1.905 5.005 3.011 7.876 2.342c1.931-.449 3.725-1.572 5.074-3.011c.281-.3 1.174-1.346 1.174-1.782c0-.524-1.15-1.774-1.502-2.116c-1.86-1.805-4.447-3.07-7.084-2.859"/><mask id="mcs1m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><use href="#mcs1p" fill="#fff" stroke="#000" stroke-width="0.68" stroke-linejoin="round" stroke-linecap="round"/></mask></defs><use class="mc-sheath" href="#mcs1p"/><use class="mc-core" href="#mcs1p" mask="url(#mcs1m)"/>',
  // quill-pen-line (文本)
  '<defs><path id="mcs2p" d="m19.673 2.389l.446.368c.154.171.271.433.361.64c.446 1.024.439 2.189.026 3.223a5.2 5.2 0 0 1-.495.94l-.183.238l-.12.469c-.51 1.841-1.317 3.621-2.552 5.092c-2.521 3.002-6.544 4.27-10.346 4.484l-.247 2.181c-.031.331-.016.959-.103 1.257a1.01 1.01 0 0 1-1.48.573c-.686-.417-.47-1.353-.409-2.014c.153-1.663.328-3.411.725-5.039C6.589 9.499 9.555 5.67 14.694 3.625a19 19 0 0 1 4.979-1.236M7.117 15.818c3.115-.26 6.43-1.274 8.505-3.746c.601-.715 1.05-1.513 1.448-2.354c-.63.327-1.264.642-1.919.914c-.326.136-.709.335-1.069.365c-.869.072-1.409-.978-.845-1.643c.206-.243.485-.311.771-.419l.788-.328a20 20 0 0 0 2.207-1.148c.834-.505 1.455-.862 1.73-1.836a2.3 2.3 0 0 0 .024-1.092c-2.889.545-5.774 1.744-7.878 3.848c-1.992 1.993-3.19 4.708-3.762 7.439"/><mask id="mcs2m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><use href="#mcs2p" fill="#fff" stroke="#000" stroke-width="0.68" stroke-linejoin="round" stroke-linecap="round"/></mask></defs><use class="mc-sheath" href="#mcs2p"/><use class="mc-core" href="#mcs2p" mask="url(#mcs2m)"/>',
  // ai-line (AI 接入)
  '<defs><path id="mcs3p" d="M11.114 4.101c.827.047 1.486.587 1.779 1.347l.797 2.336c.146.395.323.762.573 1.102c.4.542.936.98 1.548 1.262c.879.404 1.837.612 2.741.959c.206.08.404.179.579.314c1.292.989.89 2.906-.579 3.472c-1.402.539-2.984.748-4.034 1.909c-.375.415-.634.892-.828 1.414l-.797 2.336c-.322.835-1.097 1.399-2.007 1.347c-.827-.047-1.486-.587-1.779-1.347l-.797-2.336a4.4 4.4 0 0 0-.573-1.102c-.4-.542-.936-.98-1.548-1.262c-.879-.404-1.837-.612-2.741-.959a2.3 2.3 0 0 1-.579-.314c-1.292-.989-.89-2.906.579-3.472c1.402-.539 2.984-.748 4.034-1.909c.375-.415.634-.892.828-1.414l.797-2.336c.322-.835 1.097-1.399 2.007-1.347M4.113 13c.784.3 1.601.528 2.39.824c1.53.574 2.817 1.686 3.483 3.197c.407.924.658 1.938 1.014 2.866c.356-.928.607-1.942 1.014-2.866c.666-1.511 1.953-2.623 3.483-3.197c.789-.296 1.607-.524 2.39-.824c-.783-.3-1.601-.528-2.39-.824c-1.53-.574-2.817-1.686-3.483-3.197c-.407-.924-.658-1.938-1.014-2.866c-.356.928-.607 1.942-1.014 2.866c-.666 1.511-1.953 2.623-3.483 3.197c-.789.296-1.606.524-2.39.824m16.184-9.297l1.026.351c.351.147.613.418.667.808v.276a1 1 0 0 1-.421.684l-.246.124l-1.026.351l-.351 1.026c-.147.351-.418.613-.808.667h-.276a1 1 0 0 1-.685-.421l-.123-.246l-.351-1.026l-1.026-.351l-.246-.124a1 1 0 0 1-.347-1.224c.119-.269.329-.433.593-.544l1.026-.351l.351-1.026l.123-.246a1.006 1.006 0 0 1 1.225-.347c.269.119.433.329.544.593Z"/><mask id="mcs3m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><use href="#mcs3p" fill="#fff" stroke="#000" stroke-width="0.68" stroke-linejoin="round" stroke-linecap="round"/></mask></defs><use class="mc-sheath" href="#mcs3p"/><use class="mc-core" href="#mcs3p" mask="url(#mcs3m)"/>',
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
      toggle('季度过场','clock','shortSeason',['完整','精简']),
      toggle('场内对话调度','crystal','fullSerial',['弹性串行','全量串行'])] }] },
    { zh:'AI 接入', en:'AI', sections:[] },
  ];
  return { pages:host.capabilities?.aiSettings === false ? pages.filter(page=>page.en !== 'AI') : pages, syncFullscreen, resumeFullscreen };
}
