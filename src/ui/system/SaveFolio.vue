<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { slotIds, slotNoteLimit, type Slot } from '../../browser/store-v3';
import type { SystemHost } from './host';
import { dateLabel, hydration, pad, summary, useSaveTools } from './save-tools';

type Mode = 'save' | 'load';
const { root, host } = defineProps<{ root: HTMLElement; host: SystemHost }>();
const { db, revision, message, file, report, ask, backup, importFile } = useSaveTools(host,'返回留影簿');
const mode = ref<Mode>('load'), titleOnly = ref(false), visible = ref(false);
const editing = ref(''), draft = ref(''), surface = ref<HTMLElement | null>(null);
let origin: HTMLElement | null = null, locked: HTMLElement[] = [];
const records = computed(() => {
  void revision.value;
  const current = db.currentMeta, auto = db.autoMeta;
  return { current, auto, feature:auto ?? current, savedAt:db.savedAt, recording:db.autoRecord, corrupt:db.corrupt,
    cards:slotIds.map((id,i) => ({ id, number:pad(i+1), slot:db.slots.find(s => s.id === id) })) };
});
const featureScene = computed(() => host.resolveScene(records.value.feature.locationKey));
const focus = (selector: string) => root.querySelector<HTMLElement>(selector)?.focus({preventScroll:true});

function open(initialMode: Mode, options?: {fromTitle?: boolean}) {
  if (visible.value || host.stage.dataset.modal) return;
  titleOnly.value = !!options?.fromTitle || host.inTitleMenu();
  mode.value = titleOnly.value ? 'load' : initialMode;
  origin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (!origin || origin === document.body) origin = titleOnly.value
    ? host.stage.querySelector('[data-title-action="load"]') : host.stage.querySelector('[data-dialog-save]');
  locked = Array.from(host.stage.children).filter((el): el is HTMLElement =>
    el instanceof HTMLElement && el !== root && el.id !== 'actionConfirm' && !el.inert);
  locked.forEach(el => { el.inert = true; });
  root.hidden = false;
  root.dataset.mode = mode.value;
  host.stage.dataset.modal = 'folio';
  visible.value = true;
  message.value = '';
  nextTick(() => {
    surface.value?.replaceChildren(host.bakeFolio(titleOnly.value));
    focus('[data-folio-mode][aria-pressed="true"]');
  });
}
function close(returnFocus = true) {
  if (!visible.value || host.stage.dataset.modal !== 'folio') return;
  visible.value = false;
  root.hidden = true;
  delete host.stage.dataset.modal;
  locked.forEach(el => { el.inert = false; });
  locked = [];
  editing.value = '';
  if (returnFocus) {
    const action = origin?.dataset.titleAction;
    host.refreshTitle();
    if (origin?.isConnected) origin.focus({preventScroll:true});
    else (host.stage.querySelector<HTMLElement>('[data-title-action="' + (action ?? 'load') + '"]')
      ?? host.stage.querySelector<HTMLElement>('[data-title-action="enter"]'))?.focus({preventScroll:true});
  }
  origin = null;
}
defineExpose({open,close});

function switchMode(next: Mode) {
  if (next === 'save' && titleOnly.value) return;
  mode.value = next;
  root.dataset.mode = next;
  editing.value = '';
  message.value = '';
}
async function act(id: string, slot?: Slot) {
  if (!visible.value || editing.value) return;
  const auto = id === 'auto';
  const saved = auto ? records.value.auto : slot?.meta;
  const name = auto ? '自动留影' : '留影 ' + pad(slotIds.indexOf(id)+1);
  if (mode.value === 'load') {
    if (!saved || !await ask('回到这张留影？', summary(saved,host) + '。静置柜与历代档案合并保留。','读取' + name)) return;
    const ok = host.restore(() => db.load(id));
    report(ok,'已读取' + name);
    if (ok) host.enterLoaded();
  } else if (!titleOnly.value) {
    const now = summary(records.value.current,host);
    const note = saved ? '原留影：' + summary(saved,host) + '。此刻：' + now + '。' : now + '。将此刻的画面封存于此。';
    if (!await ask(saved ? '更新' + name + '？' : '封存' + name + '？',note,saved ? '确认更新' : '封存此刻',!!saved)) return;
    report(auto ? db.saveNow() : db.saveSlot(id), name + '已封存');
  }
}
async function remove(slot: Slot) {
  if (!await ask('取出这张留影？',summary(slot.meta,host) + '。这张留影与便签将一同删除。','删除留影',true)) return;
  report(db.deleteSlot(slot.id),'留影已删除');
  nextTick(() => focus(mode.value === 'save' ? '[data-slot="' + slot.id + '"] .folio-main' : '[data-folio-mode="load"]'));
}
function edit(slot: Slot) {
  editing.value = slot.id;
  draft.value = slot.note ?? '';
  nextTick(() => focus('.folio-note-editor input'));
}
function updateDraft(event: Event) {
  if (event instanceof InputEvent && event.isComposing) return;
  const input = event.currentTarget as HTMLInputElement;
  const value = Array.from(input.value).slice(0,slotNoteLimit).join('');
  if (input.value !== value) input.value = value;
  draft.value = value;
}
function finishNote(save: boolean) {
  const id = editing.value;
  if (save) {
    const ok = db.setSlotNote(id,draft.value);
    report(ok,'便签已收好');
    if (!ok) return;
  }
  editing.value = '';
  nextTick(() => focus('[data-slot="' + id + '"] [data-edit-note]'));
}
async function recover() {
  if (!await ask('忽略损坏记录？','原始数据会另存于本机，手动留影仍可读取。','忽略并开启新观测',true)) return;
  const ok = db.ignoreCorrupt();
  report(ok,'已保留损坏原件');
  if (ok) host.enterLoaded();
}
function onKey(event: KeyboardEvent) {
  event.stopPropagation();
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    if (!event.repeat) editing.value ? finishNote(false) : root.querySelector<HTMLButtonElement>('[data-folio-close]')?.click();
  } else if (event.key === 'Tab') {
    const buttons = [...root.querySelectorAll<HTMLElement>('button:enabled,input:not([type=file])')].filter(el => el.getClientRects().length && !el.closest('[inert]'));
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
}
const stop = (event: Event) => event.stopPropagation();
onMounted(() => {
  root.addEventListener('keydown',onKey);
  for (const type of ['pointerdown','pointerup','click','wheel','contextmenu']) root.addEventListener(type,stop);
});
onBeforeUnmount(() => {
  close(false);
  root.removeEventListener('keydown',onKey);
  for (const type of ['pointerdown','pointerup','click','wheel','contextmenu']) root.removeEventListener(type,stop);
});
</script>

<template>
  <div v-show="visible" class="folio-plate">
    <div ref="surface" class="folio-glass" aria-hidden="true"></div>
    <header class="folio-head">
      <h2>观测留影簿</h2>
      <div class="folio-modes" role="group" aria-label="存读模式">
        <button data-folio-mode="save" :disabled="titleOnly" :aria-pressed="mode === 'save'" @click="switchMode('save')">存入留影</button>
        <button data-folio-mode="load" :aria-pressed="mode === 'load'" @click="switchMode('load')">读取留影</button>
      </div>
      <button data-folio-close class="folio-close" aria-label="关闭留影簿" title="关闭（Esc）" @click="close()">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12 M16 4 4 16"/></svg>
      </button>
    </header>

    <template v-if="visible">
      <section v-if="records.corrupt !== null" class="folio-auto is-corrupt" aria-label="自动记录损坏">
        <div><h3>自动记录无法读取</h3><p>原始记录已保留，可先导出一份副本。</p></div>
        <button @click="host.download(records.corrupt,'lutie-corrupt.json')">导出原始损坏数据</button>
        <button @click="recover">忽略并开启新观测</button>
      </section>
      <section v-else class="folio-auto" aria-label="此刻自动留影">
        <div class="folio-photo save-photo"><img :src="featureScene.src" alt="" draggable="false"></div>
        <div class="folio-auto__text">
          <h3><small>自动留影
            <i class="folio-dot" :data-recording="records.recording" role="img"
              :aria-label="records.recording ? '自动记录开启' : '自动记录暂停'" :title="records.recording ? '自动记录开启' : '自动记录暂停'"></i>
          </small><span class="folio-place">{{ featureScene.place }}</span><em class="folio-season__sub"> · {{ records.feature.seasonTitle }}</em>
            <small v-if="records.feature.runIndex > 1">第 {{ records.feature.runIndex }} 轮</small>
          </h3>
          <p class="folio-quote" :title="records.feature.excerpt">「{{ records.feature.excerpt }}」</p>
        </div>
        <time>{{ dateLabel(records.savedAt) }}</time>
        <button :disabled="!!editing || (mode === 'load' && !records.auto)" @click="act('auto')">{{ mode === 'save' ? '更新自动档' : '读取自动档' }}</button>
      </section>

      <div class="folio-grid" aria-label="手动留影">
        <article v-for="{id,number,slot} in records.cards" :key="id" :data-slot="id" class="folio-card" :class="{'is-blank':!slot}">
          <button class="folio-main" :disabled="(!slot && mode === 'load') || !!editing"
            :aria-describedby="slot && editing !== id ? id+'-description' : undefined"
            :aria-label="(mode === 'save' ? (slot ? '覆盖留影 ' : '封存留影 ') : '读取留影 ') + number" @click="act(id,slot)">
            <span class="folio-photo" :class="slot ? 'save-photo' : 'is-unexposed'">
              <span v-if="slot" class="folio-print"><img :src="host.resolveScene(slot.meta.locationKey).src" alt="" draggable="false"></span>
              <svg v-else class="folio-watermark" viewBox="0 0 52 62" fill="none" aria-hidden="true">
                <path d="M23 5C20 17 9 24 9 35a14 14 0 0 0 28 0c0-10-10-18-14-30Z M13 35q0 10 9 11"/>
                <path d="M39 13q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8Z"/>
              </svg>
              <span class="folio-number">{{ number }}</span>
            </span>
            <span v-if="slot && editing !== id" class="folio-copy" :id="id+'-description'">
              <span class="folio-season"><span class="folio-place">{{ host.resolveScene(slot.meta.locationKey).place }}</span><em class="folio-season__sub"> · {{ slot.meta.seasonTitle }}</em>
                <small v-if="slot.meta.runIndex > 1">第 {{ slot.meta.runIndex }} 轮</small>
              </span>
              <span :class="slot.note ? 'folio-hand' : 'folio-quote'" :title="slot.meta.excerpt">{{ slot.note || '「' + slot.meta.excerpt + '」' }}</span>
              <span class="folio-imprints"><span>第 {{ pad(slot.meta.cycle) }} 年
                <i class="folio-dot" :data-hyd="slot.meta.hydKind" :title="'凝润 · ' + hydration[slot.meta.hydKind]" role="img" :aria-label="'凝润' + hydration[slot.meta.hydKind]"></i>
                <i v-if="slot.meta.hasMind" class="folio-mind" role="img" aria-label="心智已启" title="心智已启">✦</i>
              </span><time>{{ dateLabel(slot.savedAt) }}</time>
              </span>
            </span>
            <span v-else-if="!slot" class="folio-empty">
              <span>{{ mode === 'save' ? '空白留影' : '尚未封存' }}</span>
              <span v-if="mode === 'save'" class="folio-empty__action">封存此刻</span>
            </span>
          </button>
          <div v-if="slot && !editing" class="folio-tools">
            <button data-edit-note :aria-label="'编辑便签 ' + number" title="编辑便签" @click="edit(slot)">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 13-1 4 4-1 9-9-3-3Z M11 6l3 3"/></svg>
            </button>
            <button :aria-label="'删除留影 ' + number" title="删除留影" @click="remove(slot)">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10 M15 5 5 15"/></svg>
            </button>
          </div>
          <form v-if="editing === id" class="folio-note-editor" @submit.prevent="finishNote(true)">
            <label :for="'note-'+id">留影 {{ number }} · 手写便签</label>
            <input :id="'note-'+id" :value="draft" autocomplete="off" placeholder="写给这一刻（最多 28 字）"
              @input="updateDraft" @compositionend="updateDraft">
            <div><button type="button" @click="finishNote(false)">取消</button><button type="submit">收好便签</button></div>
          </form>
        </article>
      </div>
      <footer class="folio-foot">
        <span role="status">{{ message }}</span>
        <button @click="backup">导出备份</button><button @click="file?.click()">导入备份</button>
        <input ref="file" type="file" accept=".json,application/json" hidden @change="importFile">
      </footer>
    </template>
  </div>
</template>
