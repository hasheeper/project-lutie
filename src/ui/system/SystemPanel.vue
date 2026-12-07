<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import SystemLevel from './SystemLevel.vue';
import SystemChoice from './SystemChoice.vue';
import { MARK, PAGE_MARK, settingsPages } from './pages';
import type { SystemHost } from './host';

const { host, sheet } = defineProps<{ host: SystemHost; sheet: HTMLElement }>();
const pages = settingsPages(host);
const current = ref(0);
const livePage = ref<number | null>(null);
const savedRecord = ref('');
const pad = (value: number) => String(value).padStart(2, '0');
const saveTime = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'medium' });

function refreshRecord() {
  const { cycle, slice } = host.run.get();
  const timestamp = host.run.savedAt;
  const saved = timestamp === null ? '尚未保存' : `保存于 ${saveTime.format(timestamp)}`;
  savedRecord.value = `CYCLE ${pad(cycle)} / 08 · SLICE ${pad(slice)} / 42 · ${saved}`;
}
function restart() {
  host.run.reset();
  close();
}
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
  if (host.store.get('mode') === 'system') {
    host.showFace(index);
    livePage.value = index;
  }
}

function open(index?: number) {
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
  if (event.key === 'Escape') close();
}

let unsubscribe: () => void;
let unsubscribeRun: () => void;
let resting: number;
let warmTimer: number;
let idle: number;
let nextFace = 0;
function scheduleFace() {
  if (nextFace === pages.length) return;
  const warm = () => {
    host.warmFace(nextFace++);
    scheduleFace();
  };
  if (window.requestIdleCallback) idle = window.requestIdleCallback(warm, { timeout: 1500 });
  else warmTimer = window.setTimeout(warm, 160);
}

onMounted(() => {
  host.mountGlass();
  refreshRecord();
  unsubscribeRun = host.run.subscribe(refreshRecord);
  unsubscribe = host.store.on('mode', mode => {
    const on = mode === 'system';
    sheet.setAttribute('aria-hidden', String(!on));
    entry.setAttribute('aria-expanded', String(on));
    entry.setAttribute('aria-label', on ? 'Close' : 'System');
    entryLabel.textContent = on ? 'CLOSE' : 'SYSTEM';
    window.clearTimeout(resting);
    if (on) { refreshRecord(); select(current.value); }
    else resting = window.setTimeout(() => { livePage.value = null; }, 900);
  });
  entry.addEventListener('click', onEntry);
  window.addEventListener('keydown', onKey);
  warmTimer = window.setTimeout(scheduleFace, 700);
});
onBeforeUnmount(() => {
  unsubscribe();
  unsubscribeRun();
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
    <div v-for="(page, i) in pages" :key="page.en" class="page" :class="{ 'is-on': current === i }"
      role="tabpanel" :aria-label="page.zh">
      <template v-for="section in page.sections" :key="section.en">
        <h3 class="sect"><b>{{ section.zh }}</b><i>{{ section.en }}</i></h3>
        <div v-for="row in section.rows" :key="row.zh" class="row" :class="'row--' + row.kind">
          <svg class="row__mark" viewBox="0 0 24 24" aria-hidden="true"><path :d="MARK[row.mark]"/></svg>
          <span class="row__name">{{ row.zh }}</span>
          <SystemLevel v-if="row.kind === 'level'" :row="row" :live="livePage === i" :create-level="host.createLevel" />
          <SystemChoice v-else-if="row.kind === 'choice'" :row="row" :shape="host.lobes" />
          <p v-else-if="row.kind === 'record'" class="row__note">{{ savedRecord }}</p>
          <button v-else class="row__restart" type="button" @click="restart">重置本轮 · 返回 CYCLE 01</button>
        </div>
      </template>
    </div>
  </div>
</template>
