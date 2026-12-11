<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, nextTick } from 'vue';
import SheetNav from './SheetNav.vue';
import { useSheet } from './sheet';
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
  ['L','回看对话'], ['A','自动推进'], ['H','隐藏界面'], ...(host.capabilities?.manualSaves === false ? [] : [['S','打开留影簿']]),
  ['I','查看星辰详情'], ['Enter','牵引星线'], ['Esc','关闭 / 返回'],
];
function edges() {
  const el = sheet.querySelector<HTMLElement>('.page.is-on');
  if (!el) return;
  el.classList.toggle('is-scroll-top', el.scrollTop > 1);
  el.classList.toggle('is-scroll-bot', el.scrollHeight - el.clientHeight - el.scrollTop > 1);
}
const resize = new ResizeObserver(edges);
function select(index: number) {
  current.value = index;
  nextTick(edges);
  if (host.store.get('mode') === 'system') {
    host.showFace(index);
    livePage.value = index;
  }
}

let returnMode = 'observe';
function open(tab?: number | string) {
  const index = typeof tab === 'string' ? pages.findIndex(page => page.en.toLowerCase() === tab) : tab;
  if (index !== undefined && pages[index]) select(index);
  if (host.store.get('mode') === 'system') return;
  returnMode = host.llmDebug?.read()?.canRetry && host.store.get('mode') === 'web' ? 'web' : 'observe';
  host.store.set('view', 'human');
  host.store.set('mode', 'system');
}
function toggle() {
  if (host.store.get('mode') === 'system') close();
  else open();
}

let resting: number;
const close = useSheet(host, sheet, {
  mode: 'system', entry: '#sysEntry', label: '设置', faces: pages.length,
  returnMode: () => returnMode, toggle, escape: () => close(), warm: host.warmFace,
  active(on) {
    window.clearTimeout(resting);
    if (on) select(current.value);
    else resting = window.setTimeout(() => { livePage.value = null; }, 900);
  },
});
onMounted(() => {
  host.mountGlass();
  for (const el of sheet.querySelectorAll('.page__content')) resize.observe(el);
  document.addEventListener('fullscreenchange',syncFullscreen);
  if (host.records.settings.fullscreen && !document.fullscreenElement) {
    document.addEventListener('click',resumeFullscreen,{once:true});
  }
});
onBeforeUnmount(() => {
  resize.disconnect();
  document.removeEventListener('fullscreenchange',syncFullscreen);
  document.removeEventListener('click',resumeFullscreen);
  window.clearTimeout(resting);
});
defineExpose({ open, close, toggle });
</script>

<template>
  <div class="sheet__hit"></div>
  <header class="heading sheet__head">
    <h2 class="heading__title"><b>SYSTEM</b><span>观察舱设置</span></h2>
  </header>
  <SheetNav label="设置分页" prefix="nav" :pages="pages" :current="current" :marks="PAGE_MARK"
    :positions="host.nav.slice(0, pages.length)" @select="select" />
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
      <AiPage v-if="page.en === 'AI'" :host="host" :active="livePage === i" />
      </div>
    </div>
  </div>
</template>
