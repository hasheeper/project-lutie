<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue';
import { backupName, parseBackup, slotIds } from '../../browser/store-v3';
import type { SystemHost } from './host';
const { host } = defineProps<{host:SystemHost}>();
const db = host.records, revision = ref(0), message = ref('');
const file = useTemplateRef<HTMLInputElement>('file');
const refresh = () => { revision.value++; };
onBeforeUnmount(host.run.subscribe(refresh));
const date = (at: number | null) => at === null ? '尚未保存' : new Intl.DateTimeFormat('zh-CN',{
  month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false,
}).format(at);
const pad = (n:number) => String(n).padStart(2,'0');
const snapshot = computed(() => {
  void revision.value;
  const r = db.select(s=>s.run);
  return {title:'第 '+r.runIndex+' 次观察 · CYCLE '+pad(r.cycle)+' · '+r.seasonBrief.title,
    count:r.snapshots.length, at:db.savedAt, auto:db.hasAuto, slots:db.slots,
    reset:db.canReset, demo:db.demoStart, corrupt:db.corrupt};
});
function report(ok:boolean, text:string) { message.value = ok ? text : '记录未能写入，请检查本机存储空间。'; refresh(); }
async function confirm(title:string,note:string,accept:string,warning=false) {
  return host.confirm({title,note,accept,cancel:'返回设置',warning});
}
async function slotAction(action:'存入当前'|'覆盖'|'读取'|'删除',id:string) {
  const target = id === 'auto' ? '自动槽' : '手动槽 '+pad(slotIds.indexOf(id)+1);
  if (!await confirm(action+' · '+target, {存入当前:'把此刻的观测保存到此槽。',覆盖:'此槽的旧记录将被替换。',
      读取:'回到此槽的观测时刻。静置柜与历代档案将合并保留。',删除:'此槽的备份将被移除。'}[action],action,action==='删除'||action==='覆盖')) return;
  if (action === '读取') {
    const ok=host.restore(()=>db.load(id)); report(ok,'已读取'); if (ok) host.enterLoaded();
  } else report(action === '删除' ? db.deleteSlot(id) : db.saveSlot(id),target+'已更新');
}
async function reset() {
  if (!await confirm('重置本轮观测？','回到本轮起点，已封存的档案会保留。','重置本轮',true)) return;
  const ok = host.restore(()=>host.legacy ? (host.run.reset(), true) : db.reset()); report(ok,'本轮已重置'); if(ok) host.enterLoaded();
}
async function clearAll() {
  if (!await confirm('清空全部记录？','自动档、六个手动槽、静置柜晶核、历代档案和研究事实都将清空。','确认清空全部记录',true)) return;
  report(host.restore(()=>db.clearAll()),'全部观测记录已清空');
}
function backup() {
  try { host.download(db.exportBackup(),backupName()); message.value='备份已导出'; }
  catch(e) { message.value=String(e); }
}
async function importFile() {
  const input=file.value!, source=input.files?.[0]; input.value=''; if(!source) return;
  try {
    const text=await source.text();
    parseBackup(text);
    if(await confirm('导入观测备份？','自动档及手动槽将由备份替换，永久档案合并保留。','导入备份',true)){
      const ok=host.restore(()=>db.importBackup(text)); report(ok,'备份已导入'); if(ok) host.enterLoaded();
    }
  } catch(e) { message.value='无法导入 · '+(e instanceof Error ? e.message : String(e)); }
}
async function recover() {
  if(await confirm('忽略损坏记录？','原始数据将保存在本机的损坏记录备份中。','开启新观测',true))
    report(db.ignoreCorrupt(),'已保留原文件，可开始新观测');
}
</script>
<template>
  <div v-if="snapshot.corrupt !== null" class="sys-line"><span>自动记录损坏</span>
    <button @click="host.download(snapshot.corrupt,'lutie-corrupt.json')">导出原始损坏数据</button><button @click="recover">忽略并开启新观测</button></div>
  <template v-if="!host.legacy">
    <div class="sys-line"><div><strong>当前进度</strong><small>{{ snapshot.title }} · 快照 {{ snapshot.count }} 段 · {{ date(snapshot.at) }}</small></div>
      <button class="primary" @click="report(db.saveNow(),'当前进度已保存')">立即保存</button></div>
    <h3 class="sect"><b>观测槽位</b><i>SLOTS</i></h3>
    <div class="sys-line"><span>自动槽 · {{ snapshot.auto ? date(snapshot.at) : '空槽位' }}</span>
      <button :disabled="!snapshot.auto" @click="slotAction('读取','auto')">读取</button></div>
    <div v-for="(id,index) in slotIds" :key="id" class="sys-line" :data-slot="id">
      <template v-for="slot in [snapshot.slots.find(s=>s.id===id)]" :key="id">
        <div><strong>{{ pad(index+1) }} · {{ slot ? '第 '+slot.meta.runIndex+' 轮 · CYCLE '+pad(slot.meta.cycle) : '空槽位' }}</strong>
          <small v-if="slot">{{ slot.meta.seasonTitle }} · 快照 {{ slot.meta.snapshotCount }} 段 · {{ date(slot.savedAt) }}</small></div>
        <div class="sys-actions"><button @click="slotAction(slot?'覆盖':'存入当前',id)">{{ slot?'覆盖':'存入当前' }}</button>
          <template v-if="slot"><button @click="slotAction('读取',id)">读取</button><button class="danger" @click="slotAction('删除',id)">删除</button></template></div>
      </template>
    </div>
    <h3 class="sect"><b>备份与重置</b><i>BACKUP &amp; RESET</i></h3>
    <div class="sys-actions"><button @click="backup">导出全部备份</button><button @click="file?.click()">导入备份</button>
      <input ref="file" type="file" accept=".json,application/json" hidden @change="importFile"></div>
  </template>
  <div class="sys-actions"><button class="row__restart" :disabled="!host.legacy && !snapshot.reset" @click="reset">重置本轮 · 回到 CYCLE {{ !host.legacy && snapshot.demo ? '02' : '01' }}</button>
    <button v-if="!host.legacy" class="danger" @click="clearAll">清空全部记录</button></div>
  <p v-if="message" class="sys-message" role="status">{{ message }}</p>
</template>
