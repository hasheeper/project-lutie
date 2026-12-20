<script setup lang="ts">
import type { Folio, FolioRequest } from '@koma/protocol';
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue';
import { slotIds, slotNoteLimit, type Slot } from '../../browser/store-v3';
import type { SystemHost } from './host';
import { dateLabel, hydration, pad, summary, useSaveTools } from './save-tools';

import SheetNav from './SheetNav.vue';
import SystemChoice from './SystemChoice.vue';
import { MARK, type ChoiceRow } from './pages';
import { useSheet } from './sheet';

const tabs = [{zh:'存入',key:'save'}, {zh:'读取',key:'load'}, {zh:'维护',key:'archive'}] as const;
type Mode = (typeof tabs)[number]['key'];
// Vector-slimmed MingCute Line (Apache-2.0): archive-line / unarchive-line / database-backup-line.
const marks = [
  '<defs><path id="mcf0p" d="M11 14.186V11c.05-.755.802-1.269 1.5-.866c.152.088.278.214.366.366c.101.175.121.302.134.5v3.186c.253-.253.497-.575.862-.673c.731-.196 1.421.494 1.225 1.225c-.052.194-.128.299-.259.448l-2.121 2.121c-.204.179-.429.293-.707.293s-.503-.114-.707-.293l-2.121-2.121c-.131-.149-.207-.254-.259-.448c-.196-.731.494-1.421 1.224-1.225c.366.098.61.42.863.673m-6.114 6.807C3.798 20.894 3.04 20.092 3 19V7.414c.01-.296.067-.584.194-.853c.099-.209.235-.393.392-.561L6 3.586A2.12 2.12 0 0 1 7.414 3h9.172c.43.015.84.137 1.189.395l.225.191L20.414 6c.37.396.568.872.586 1.414V19c-.042 1.135-.865 1.958-2 2H5ZM5 9l.006 9.994h13.988L19 9Zm2.416-3.995L5.414 7h13.172l-2.002-1.995Z"/><mask id="mcf0m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><use href="#mcf0p" fill="#fff" stroke="#000" stroke-width="0.68" stroke-linejoin="round" stroke-linecap="round"/></mask></defs><use class="mc-sheath" href="#mcf0p"/><use class="mc-core" href="#mcf0p" mask="url(#mcf0m)"/>',
  '<defs><path id="mcf1p" d="M11 13.814c-.253.253-.497.575-.862.673c-.731.196-1.421-.494-1.225-1.225c.052-.194.128-.299.259-.448l2.121-2.121c.204-.179.429-.293.707-.293s.503.114.707.293l2.121 2.121c.131.149.207.254.259.448c.196.731-.494 1.421-1.225 1.225c-.365-.098-.609-.42-.862-.673V17c-.013.198-.033.325-.134.5a1 1 0 0 1-.607.466c-.656.176-1.217-.327-1.259-.966Zm-6.114 7.179C3.798 20.894 3.04 20.092 3 19V7.414c.01-.296.067-.584.194-.853c.099-.209.235-.393.392-.561L6 3.586A2.12 2.12 0 0 1 7.414 3h9.172c.43.015.84.137 1.189.395l.225.191L20.414 6c.37.396.568.872.586 1.414V19c-.042 1.135-.865 1.958-2 2H5ZM5 9l.006 9.994h13.988L19 9Zm2.416-3.995L5.414 7h13.172l-2.002-1.995Z"/><mask id="mcf1m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><use href="#mcf1p" fill="#fff" stroke="#000" stroke-width="0.68" stroke-linejoin="round" stroke-linecap="round"/></mask></defs><use class="mc-sheath" href="#mcf1p"/><use class="mc-core" href="#mcf1p" mask="url(#mcf1m)"/>',
  '<defs><path id="mcf2p" d="M5 10.405v2.044a.8.8 0 0 0 .057.298c.117.296.389.533.636.719c1.04.779 2.417 1.122 3.677 1.328q.964.156 1.941.192c.124.005.722-.017.967.053c.43.125.731.533.722.981a1 1 0 0 1-.307.701c-.396.381-.985.284-1.48.263c-2.154-.09-4.323-.509-6.213-1.579v2.044a.8.8 0 0 0 .057.298c.117.296.389.533.636.719c1.312.983 3.354 1.354 4.948 1.481l.67.039c.124.005.722-.017.967.053c.838.243.969 1.415.205 1.837c-.557.307-2.758.004-3.456-.112C6.792 21.393 3.097 20.291 3 17.5v-10c.038-1.087.673-1.969 1.531-2.594c3.075-2.24 8.847-2.3 12.354-1.228c1.474.45 3.379 1.333 3.941 2.897c.109.302.163.605.174.925v4l-.034.259c-.226.842-1.396.996-1.832.241c-.101-.175-.121-.302-.134-.5v-1.095c-3.791 2.146-10.209 2.146-14 0m6.311-5.391a14.8 14.8 0 0 0-3.1.433c-.96.246-2.017.6-2.761 1.288c-1.014.938-.021 1.656.893 2.132c.427.223.88.395 1.339.537c2.617.811 6.019.811 8.636 0c.769-.238 2.296-.823 2.625-1.657c.284-.721-.786-1.354-1.286-1.614c-1.85-.963-4.294-1.2-6.346-1.119m6.818 10.993c.204.204.407.386.484.676a1.01 1.01 0 0 1-.98 1.256c-.203-.003-.323-.051-.501-.142l-1.768-1.061c-.305-.212-.503-.522-.484-.906c.022-.455.35-.735.682-.999c1.206-.96 2.906-1.063 4.266-.388c.702.349 1.27.929 1.66 1.602c1.001 1.723.47 4.078-1.167 5.211a4.1 4.1 0 0 1-2.53.737c-1.303-.052-2.549-.81-3.215-1.926c-.243-.407-.408-.848-.139-1.292a1.01 1.01 0 0 1 1.374-.336c.314.19.405.528.621.801a2.02 2.02 0 0 0 2.512.521c1.396-.751 1.396-2.771 0-3.522c-.262-.141-.524-.194-.815-.232"/><mask id="mcf2m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><use href="#mcf2p" fill="#fff" stroke="#000" stroke-width="0.68" stroke-linejoin="round" stroke-linecap="round"/></mask></defs><use class="mc-sheath" href="#mcf2p"/><use class="mc-core" href="#mcf2p" mask="url(#mcf2m)"/>',
];
const { root, host } = defineProps<{ root: HTMLElement; host: SystemHost }>();
const { db, revision, message, file, report, ask, backup, importFile } = useSaveTools(host,'返回留影簿');
const mode = ref<Mode>('load'), titleOnly = ref(false), visible = ref(false);
const editing = ref(''), draft = ref('');
const current = computed(() => tabs.findIndex(tab => tab.key === mode.value));
type Card = Pick<Slot,'id'|'note'|'meta'|'savedAt'> & {version?:string;atHead?:boolean;branchName?:string};
const remote = shallowRef<Folio>();
const busy = ref(false);
async function sync(operation:FolioRequest['operation'], id?:string, version?:string|null, note?:string, fork?:boolean) {
  if (!host.hostedFolio || busy.value) return false;
  busy.value = true;
  try {
    remote.value = await host.hostedFolio(operation,id,version,note,fork);
    return true;
  } catch (error) {
    message.value = error instanceof Error ? error.message : '留影同步失败，请重新打开留影簿。';
    return false;
  } finally {
    busy.value = false;
  }
}
const records = computed(() => {
  if (remote.value) {
    const data = remote.value;
    const current = data.auto.meta as Slot['meta'];
    const cards = slotIds.map((id,i) => {
      const entry = data.slots.find(item => item.id === id);
      const slot: Card | undefined = entry && {...entry,meta:entry.summary.meta as Slot['meta']};
      return {id,number:pad(i+1),slot};
    });
    return {current,auto:current,reset:false,feature:current,savedAt:data.savedAt,recording:true,corrupt:null,cards};
  }
  void revision.value;
  const current = db.currentMeta, auto = db.autoMeta;
  return { current, auto, reset:db.canReset, feature:auto ?? current, savedAt:db.savedAt, recording:db.autoRecord, corrupt:db.corrupt,
    cards:slotIds.map((id,i) => ({ id, number:pad(i+1), slot:db.slots.find(s => s.id === id) })) };
});
const featureScene = computed(() => host.resolveScene(records.value.feature.locationKey));
const focus = (selector: string) => root.querySelector<HTMLElement>(selector)?.focus({preventScroll:true});

const recordChoice = computed<ChoiceRow>(() => ({
  kind:'choice', zh:'自动记录', mark:'drop', options:['开启','关闭'], value:records.value.recording ? 0 : 1,
  apply: i => titleOnly.value ? db.setSetting('autoRecord', i === 0) : host.run.setAutoRecord(i === 0),
}));
function select(next: Mode) {
  if (next === 'save' && titleOnly.value) return;
  mode.value = next;
  root.dataset.mode = next;
  editing.value = '';
  message.value = '';
  if (visible.value) host.showFolioFace(current.value);
  if (next === 'archive') nextTick(host.mountFolioGlass);
}
function open(initialMode: Mode = 'save', options?: {fromTitle?: boolean}) {
  if (host.stage.dataset.modal) return;
  titleOnly.value = Boolean(options?.fromTitle || host.inTitleMenu());
  select(titleOnly.value && initialMode === 'save' ? 'load' : initialMode);
  if (host.hostedFolio && !busy.value) {
    remote.value = undefined;
    void sync('list');
  }
  host.store.set('view','human');
  host.store.set('mode','folio');
}
const isOpen = () => host.store.get('mode') === 'folio';
const toggle = () => { if (isOpen()) close(); else open(); };
const close = useSheet(host, root, {
  mode:'folio', entry:'#folioEntry', label:'留影', faces:tabs.length, toggle, warm:host.warmFolioFace,
  escape: () => { if (editing.value) finishNote(false); else close(); },
  active(on) {
    visible.value = on;
    if (on) host.showFolioFace(current.value);
    else editing.value = '';
  },
});
onMounted(host.mountFolioGlass);
defineExpose({open,close,toggle,isOpen});

async function act(id: string, slot?: Card) {
  if (!visible.value || editing.value || busy.value) return;
  const auto = id === 'auto';
  const saved = auto ? records.value.auto : slot?.meta;
  const name = auto ? '自动留影' : '留影 ' + pad(slotIds.indexOf(id)+1);
  if (mode.value === 'load') {
    if (!saved) return;
    if (host.hostedFolio && slot && !slot.atHead) {
      const choice=await host.choose({
        title:'回到这张留影？',
        note:summary(saved,host)+'。读取将替换「'+slot.branchName+'」的当前进度。',
        actions:[{id:'cancel',label:'取消'},{id:'fork',label:'保留原进度并分叉'},{id:'accept',label:'读取'+name}],
      });
      if (choice!=='fork' && choice!=='accept') return;
      if (await sync('load',id,slot.version,undefined,choice==='fork')) host.enterLoaded();
      return;
    }
    const effect = host.hostedFolio ? '。继续这条分支的最新进度。' : '。静置柜与历代档案合并保留。';
    if (!await ask('回到这张留影？', summary(saved,host) + effect,'读取' + name)) return;
    if (host.hostedFolio) {
      if (auto || await sync('load',id,slot?.version)) host.enterLoaded();
      return;
    }
    const ok = host.restore(() => db.load(id));
    report(ok,'已读取' + name);
    if (ok) host.enterLoaded();
  } else if (!titleOnly.value) {
    const now = summary(records.value.current,host);
    const note = saved ? '原留影：' + summary(saved,host) + '。此刻：' + now + '。' : now + '。将此刻的画面封存于此。';
    if (!await ask(saved ? '更新' + name + '？' : '封存' + name + '？',note,saved ? '确认更新' : '封存此刻',!!saved)) return;
    if (host.hostedFolio) {
      if (!auto && await sync('save',id,slot?.version ?? null)) report(true,name + '已封存');
      return;
    }
    report(auto ? db.saveNow() : db.saveSlot(id), name + '已封存');
  }
}
async function remove(slot: Card) {
  if (!await ask('取出这张留影？',summary(slot.meta,host) + '。这张留影与便签将一同删除。','删除留影',true)) return;
  if (host.hostedFolio) {
    if (!await sync('delete',slot.id,slot.version)) return;
    report(true,'留影已删除');
  } else report(db.deleteSlot(slot.id),'留影已删除');
  nextTick(() => focus(mode.value === 'save' ? '[data-slot="' + slot.id + '"] .folio-main' : '[data-folio-mode="load"]'));
}
function edit(slot: Card) {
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
async function finishNote(save: boolean) {
  const id = editing.value;
  if (save) {
    const version = remote.value?.slots.find(slot => slot.id === id)?.version;
    const ok = host.hostedFolio ? await sync('note',id,version,draft.value) : db.setSlotNote(id,draft.value);
    if (host.hostedFolio && !ok) return;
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
async function reset() {
  if (!await ask('重置本轮观测？','回到本轮起点，已封存的档案会保留。','重置本轮',true)) return;
  const ok = host.restore(() => db.reset());
  report(ok,'本轮已重置');
  if (ok) host.enterLoaded();
}
async function clearAll() {
  if (await ask('清空全部记录？','自动档、手动留影、静置柜晶核、历代档案和研究事实都将清空。','确认清空全部记录',true))
    report(host.restore(() => db.clearAll()),'全部观测记录已清空');
}
</script>

<template>
  <div class="sheet__hit"></div>
  <header class="heading sheet__head folio-sheet__head"><h2>观测留影</h2></header>
  <SheetNav label="留影分页" prefix="folioNav" :pages="tabs" :marks="marks" :positions="host.folioNav"
    :current="current" :disabled="titleOnly ? 0 : undefined" @select="select(tabs[$event].key)" />
  <div v-if="visible" class="folio-sheet__pages" role="tabpanel" :aria-label="tabs[current].zh">
    <div v-if="host.hostedFolio && mode === 'archive'" class="folio-archive">
      <h3 class="sect"><b>记录</b></h3>
      <div class="row"><svg class="row__mark" viewBox="0 0 24 24" aria-hidden="true"><path :d="MARK.drop"/></svg>
        <span class="row__name">自动留影随当前分支更新</span></div>
      <h3 class="sect"><b>Koma Stage</b></h3>
      <div class="row"><svg class="row__mark" viewBox="0 0 24 24" aria-hidden="true"><path :d="MARK.depth"/></svg>
        <span class="row__name">会话、分支与手动快照</span>
        <button class="folio-action" @click="host.openLauncher?.()">返回启动器</button></div>
    </div>
    <div v-else-if="host.hostedFolio && !remote" class="folio-archive">
      <button v-if="!busy" class="folio-action" @click="sync('list')">重新读取</button>
    </div>
    <template v-else-if="mode !== 'archive'">
      <h3 class="sect"><b>自动留影</b><i class="folio-dot" :data-recording="records.recording" role="img"
        :aria-label="records.recording ? '自动记录开启' : '自动记录暂停'" :title="records.recording ? '自动记录开启' : '自动记录暂停'"></i></h3>
      <div v-if="records.corrupt !== null" class="folio-auto is-corrupt">
        <span>自动记录无法读取</span>
        <button class="folio-action" @click="host.download(records.corrupt,'lutie-corrupt.json')">导出原始损坏数据</button>
        <button class="folio-action" @click="recover">忽略并开启新观测</button>
      </div>
      <div v-else class="folio-auto">
        <div class="folio-photo"><img :src="featureScene.src" alt="" draggable="false"></div>
        <div class="folio-auto__text"><div class="folio-season"><span class="folio-place">{{ records.feature.placeLabel }}</span>
          <em class="folio-season__sub"> · 第 {{ records.feature.runIndex }} 周目 · {{ records.feature.phaseLabel }} · {{ records.feature.endingTitle || records.feature.seasonTitle }}</em></div>
          <p class="folio-quote" :title="records.feature.excerpt">「{{ records.feature.excerpt }}」</p>
        </div>
        <time>{{ dateLabel(records.savedAt) }}</time>
        <span v-if="host.hostedFolio && mode === 'save'" class="folio-action">已自动记录</span>
        <button v-else class="folio-action" :disabled="busy || !!editing || (mode === 'load' && !records.auto)" @click="act('auto')">{{ mode === 'save' ? '更新自动档' : '读取自动档' }}</button>
      </div>
      <h3 class="sect"><b>手动留影</b></h3>
      <div class="folio-grid" :inert="busy" aria-label="手动留影">
        <article v-for="{id,number,slot} in records.cards" :key="id" :data-slot="id" class="folio-card" :class="{'is-blank':!slot}">
          <button class="folio-main" :disabled="(!slot && mode === 'load') || !!editing"
            :aria-describedby="slot && editing !== id ? id+'-description' : undefined"
            :aria-label="(mode === 'save' ? (slot ? '覆盖留影 ' : '封存留影 ') : '读取留影 ') + number" @click="act(id,slot)">
            <span class="folio-photo" :class="{'is-unexposed': !slot}">
              <img v-if="slot" :src="host.resolveScene(slot.meta.locationKey).src" alt="" draggable="false">
              <svg v-else class="folio-watermark" viewBox="0 0 52 62" fill="none" aria-hidden="true">
                <path d="M23 5C20 17 9 24 9 35a14 14 0 0 0 28 0c0-10-10-18-14-30Z M13 35q0 10 9 11"/>
                <path d="M39 13q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8Z"/>
              </svg>
              <span class="folio-number">{{ number }}</span>
            </span>
            <span v-if="slot && editing !== id" class="folio-copy" :id="id+'-description'">
              <span class="folio-season"><span class="folio-place">{{ slot.meta.placeLabel }}</span><em class="folio-season__sub"> · {{ slot.meta.phaseLabel }}</em>
              </span>
              <span :class="slot.note ? 'folio-hand' : 'folio-quote'" :title="slot.note || slot.meta.excerpt">{{ slot.note || '「' + slot.meta.excerpt + '」' }}</span>
              <span class="folio-imprints"><span>第 {{ slot.meta.runIndex }} 周目 · 第 {{ pad(slot.meta.cycle) }} 年
                <i class="folio-dot" :data-hyd="slot.meta.hydKind" :title="'凝润 · ' + hydration[slot.meta.hydKind]" role="img" :aria-label="'凝润' + hydration[slot.meta.hydKind]"></i>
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
              <svg viewBox="0 0 24 24" aria-hidden="true"><defs><path :id="'mced-'+id" d="M3.738 20.967c-.454-.122-.712-.516-.742-.966v-5.243c.015-.43.137-.84.395-1.189l.191-.225L13.896 3.03c.69-.638 1.714-.781 2.515-.25l.313.25l4.243 4.243c.771.834.771 1.994 0 2.828l-2.433 2.433l-7.881 7.881c-.396.37-.872.567-1.414.586H3.996Zm1.263-6.207l-.005 4.241l4.241-.005l7.176-7.169l-4.243-4.242Zm8.583-8.59l4.243 4.243l1.714-1.726l-4.231-4.231Z"/><mask :id="'mcedm-'+id" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><use :href="'#mced-'+id" fill="#fff" stroke="#000" stroke-width="0.38" stroke-linejoin="round" stroke-linecap="round"/></mask></defs><use class="mc-core" :href="'#mced-'+id" :mask="'url(#mcedm-'+id+')'"/></svg>
            </button>
            <button :aria-label="'删除留影 ' + number" title="删除留影" @click="remove(slot)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><defs><path :id="'mcdl-'+id" d="M10.586 12.001L4.929 6.344c-.359-.41-.404-1.01 0-1.414c.404-.405 1.005-.359 1.414 0L12 10.586l5.657-5.656c.409-.359 1.01-.404 1.414 0s.359 1.005 0 1.414l-5.657 5.657l5.657 5.656c.359.41.404 1.011 0 1.415s-1.005.359-1.414 0L12 13.415l-5.657 5.657c-.409.359-1.01.404-1.414 0s-.359-1.005 0-1.414Z"/><mask :id="'mcdlm-'+id" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><use :href="'#mcdl-'+id" fill="#fff" stroke="#000" stroke-width="0.38" stroke-linejoin="round" stroke-linecap="round"/></mask></defs><use class="mc-core" :href="'#mcdl-'+id" :mask="'url(#mcdlm-'+id+')'"/></svg>
            </button>
          </div>
          <form v-if="editing === id" class="folio-note-editor" @keydown.enter="($event.isComposing || $event.keyCode === 229) && $event.preventDefault()" @submit.prevent="finishNote(true)">
            <label :for="'note-'+id">留影 {{ number }} · 手写便签</label>
            <input :id="'note-'+id" :value="draft" autocomplete="off" placeholder="写给这一刻（最多 28 字）"
              @input="updateDraft" @compositionend="updateDraft">
            <div><button type="button" @click="finishNote(false)">取消</button><button type="submit">收好便签</button></div>
          </form>
        </article>
      </div>
    </template>
    <div v-else class="folio-archive">
      <h3 class="sect"><b>记录</b></h3>
      <div class="row"><svg class="row__mark" viewBox="0 0 24 24" aria-hidden="true"><path :d="MARK.drop"/></svg>
        <span class="row__name">自动记录</span><SystemChoice :row="recordChoice" :shape="host.lobes"/></div>
      <h3 class="sect"><b>备份</b></h3>
      <div class="row"><svg class="row__mark" viewBox="0 0 24 24" aria-hidden="true"><path :d="MARK.depth"/></svg>
        <span class="row__name">本机存档</span>
        <div class="folio-actions"><button class="folio-action" @click="backup">导出备份</button><button class="folio-action" @click="file?.click()">导入备份</button>
          <input ref="file" type="file" accept=".json,application/json" hidden @change="importFile"></div></div>
      <h3 class="sect"><b>重置</b></h3>
      <div class="row"><svg class="row__mark" viewBox="0 0 24 24" aria-hidden="true"><path :d="MARK.clock"/></svg>
        <span class="row__name">观测进度</span><div class="folio-actions is-danger">
          <button class="folio-action" :disabled="!records.reset" @click="reset">重置本轮</button>
          <button class="folio-action" @click="clearAll">清空全部记录</button></div></div>
    </div>
  </div>
  <p class="folio-receipt" role="status" aria-live="polite">{{ message }}</p>
</template>
