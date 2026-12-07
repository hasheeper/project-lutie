<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, nextTick } from 'vue';
import SavePage from './SavePage.vue';
import AiPage from './AiPage.vue';
import SystemLevel from './SystemLevel.vue';
import SystemChoice from './SystemChoice.vue';
import { MARK, PAGE_MARK, settingsPages } from './pages';
import type { SystemHost } from './host';

const { host, sheet } = defineProps<{ host: SystemHost; sheet: HTMLElement }>();
const { pages, syncFullscreen, resumeFullscreen } = settingsPages(host);
const current = ref(0);
const livePage = ref<number | null>(null);
const controls = [
  ['V','切换感官视角'], ['T','观察窗自由低语'], ['Space / →','推进对白'], ['1–3','剧场选择'],
  ['L','回看对话'], ['A','自动推进'], ['H','隐藏界面'], ['S','打开存档'],
  ['I','查看星辰详情'], ['Enter','牵引星线'], ['Esc','关闭 / 返回'],
];
function edges() {
  const el = sheet.querySelector<HTMLElement>('.page.is-on');
  if (!el) return;
  el.classList.toggle('is-scroll-top', el.scrollTop > 1);
  el.classList.toggle('is-scroll-bot', el.scrollHeight - el.clientHeight - el.scrollTop > 1);
}
const resize = new ResizeObserver(edges);
const entry = host.stage.querySelector<HTMLButtonElement>('#sysEntry')!;
const entryLabel = host.stage.querySelector<HTMLElement>('#sysEntryLabel')!;
const tabs = host.nav.map(([x, y, r], i) => ({
  button: {
    left: (x - r - 2) + 'px', top: (y - r - 2) + 'px', '--cx': (r + 2) + 'px', '--cy': (r + 2) + 'px',
    '--bob': (-i * 2.3).toFixed(1) + 's', '--i': i,
  },
  label: { left: (x + r + 15) + 'px', top: y + 'px' },
}));

function select(index: number) {
  current.value = index;
  nextTick(edges);
  if (host.store.get('mode') === 'system') {
    host.showFace(index);
    livePage.value = index;
  }
}

function open(tab?: number | string) {
  const index = typeof tab === 'string' ? pages.findIndex(page => page.en.toLowerCase() === tab) : tab;
  if (index !== undefined && pages[index]) select(index);
  if (host.store.get('mode') === 'system') return;
  host.store.set('view', 'human');
  host.store.set('mode', 'system');
}
function close() {
  if (host.store.get('mode') === 'system') host.store.set('mode', 'observe');
}
function toggle() {
  if (host.store.get('mode') === 'system') close();
  else open();
}
defineExpose({ open, close, toggle });

function onEntry() {
  entry.classList.remove('is-popped');
  void entry.offsetWidth;
  entry.classList.add('is-popped');
  toggle();
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && !host.stage.dataset.modal && !event.isComposing) close();
}

let unsubscribe: () => void;

let resting: number;
let warmTimer: number;
let idle: number;
let nextFace = 0;
const stageChanges = new MutationObserver(scheduleFace);
function scheduleFace() {
  window.clearTimeout(warmTimer);
  window.cancelIdleCallback?.(idle);
  if (nextFace === pages.length || host.inTitleMenu() || host.stage.dataset.modal || host.store.get('mode') === 'system') return;
  // Each unused face takes longer than a frame. Wait for a quiet chamber
  // between surfaces and cancel as soon as a foreground transition starts.
  warmTimer = window.setTimeout(() => {
    const warm = () => { host.warmFace(nextFace++); scheduleFace(); };
    if (window.requestIdleCallback) idle = window.requestIdleCallback(warm);
    else warm();
  }, 1100);
}

onMounted(() => {
  host.mountGlass();
  // The title opens on Audio. Bake that large film before the first menu
  // click so producing its highlights cannot interrupt the defocus transition.
  if (host.inTitleMenu()) host.warmFace(nextFace++);
  for (const el of sheet.querySelectorAll('.page__content')) resize.observe(el);
  document.addEventListener('fullscreenchange',syncFullscreen);
  if (host.records.settings.fullscreen && !document.fullscreenElement) {
    document.addEventListener('click',resumeFullscreen,{once:true});
  }
  unsubscribe = host.store.on('mode', mode => {
    const on = mode === 'system';
    sheet.setAttribute('aria-hidden', String(!on));
    entry.setAttribute('aria-expanded', String(on));
    const backToTitle = on && host.inTitleMenu();
    entry.setAttribute('aria-label', backToTitle ? '返回标题' : on ? 'Close' : 'System');
    entryLabel.textContent = backToTitle ? '返回标题' : on ? 'CLOSE' : 'SYSTEM';
    window.clearTimeout(resting);
    if (on) { select(current.value); }
    else resting = window.setTimeout(() => { livePage.value = null; }, 900);
  });
  entry.addEventListener('click', onEntry);
  window.addEventListener('keydown', onKey);
  stageChanges.observe(host.stage, {attributes:true, attributeFilter:['data-title','data-mode','data-modal']});
  scheduleFace();
});
onBeforeUnmount(() => {
  unsubscribe();
  resize.disconnect();
  stageChanges.disconnect();
  document.removeEventListener('fullscreenchange',syncFullscreen);
  document.removeEventListener('click',resumeFullscreen);
  entry.removeEventListener('click', onEntry);
  window.removeEventListener('keydown', onKey);
  window.clearTimeout(resting);
  window.clearTimeout(warmTimer);
  window.cancelIdleCallback?.(idle);
});
</script>

<template>
  <div class="sheet__hit"></div>
  <header class="heading sheet__head">
    <h2 class="heading__title"><b>SYSTEM</b><span>观察舱设置</span></h2>
    <p class="heading__sub">WITH LIGHT AND WATER</p>
  </header>
  <nav class="sheet__nav" role="tablist" aria-label="Pages">
    <template v-for="(page, i) in pages" :key="page.en">
      <button type="button" class="w bubble nav glass" :class="{ 'is-active': current === i }"
        :data-glass="'nav' + i" role="tab" :aria-selected="current === i"
        :aria-label="page.zh + ' ' + page.en" :style="tabs[i].button" @click="select(i)">
        <svg class="bubble__icon" viewBox="0 0 40 40" aria-hidden="true" v-html="PAGE_MARK[i]"></svg>
      </button>
      <span class="nav__label" :class="{ 'is-active': current === i }" :style="tabs[i].label" @click="select(i)">
        <b>{{ page.zh }}</b><i>{{ page.en }}</i>
      </span>
    </template>
  </nav>
  <div class="sheet__pages">
    <div v-for="(page, i) in pages" :key="page.en" class="page"
      :class="{ 'is-on': current === i, 'page--audio': page.en === 'AUDIO' }"
      role="tabpanel" :aria-label="page.zh" :inert="current !== i" @scroll="edges">
      <div class="page__content">
      <template v-for="section in page.sections" :key="section.en">
        <h3 class="sect"><b>{{ section.zh }}</b><i>{{ section.en }}</i></h3>
        <div v-for="row in section.rows" :key="row.zh" class="row" :class="'row--' + row.kind">
          <svg class="row__mark" viewBox="0 0 24 24" aria-hidden="true"><path :d="MARK[row.mark]"/></svg>
          <span class="row__name">{{ row.zh }}</span>
          <SystemLevel v-if="row.kind === 'level'" :row="row" :live="livePage === i" :create-level="host.createLevel" />
          <SystemChoice v-else-if="row.kind === 'choice'" :row="row" :shape="host.lobes" />
        </div>
      </template>
      <template v-if="page.en === 'TEXT'"><h3 class="sect"><b>交互按键</b><i>CONTROLS</i></h3>
        <dl class="controls-grid"><div v-for="[key, label] in controls" :key="key"><dt>{{ key }}</dt><dd>{{ label }}</dd></div></dl>
      </template>
      <SavePage v-if="page.en === 'SAVE' && livePage === i" :host="host" />
      <AiPage v-if="page.en === 'AI'" :host="host" :active="livePage === i" />
      </div>
    </div>
  </div>
</template>
