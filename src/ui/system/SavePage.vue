<script setup lang="ts">
import { computed } from 'vue';
import type { SystemHost } from './host';
import { MARK } from './pages';
import { useSaveTools } from './save-tools';
const { host } = defineProps<{host:SystemHost}>();
const { db, revision, message, file, report, ask, backup, importFile } = useSaveTools(host,'返回设置');
const snapshot = computed(() => {
  void revision.value;
  const meta = db.currentMeta;
  return {meta, scene:host.resolveScene(meta.locationKey), reset:db.canReset};
});
async function reset() {
  if (!await ask('重置本轮观测？','回到本轮起点，已封存的档案会保留。','重置本轮',true)) return;
  const ok = host.restore(()=>host.legacy ? (host.run.reset(), true) : db.reset());
  report(ok,'本轮已重置');
  if (ok) host.enterLoaded();
}
async function clearAll() {
  if (await ask('清空全部记录？','自动档、手动留影、静置柜晶核、历代档案和研究事实都将清空。','确认清空全部记录',true))
    report(host.restore(()=>db.clearAll()),'全部观测记录已清空');
}
</script>
<template>
  <template v-if="!host.legacy">
    <h3 class="sect"><b>观测留影</b><i>FOLIO</i></h3>
    <article class="save-preview">
      <div class="save-photo"><img :src="snapshot.scene.src" alt="" draggable="false"></div>
      <div class="save-preview__details">
        <h4>{{ snapshot.scene.place }} · {{ snapshot.meta.seasonTitle }}</h4>
        <p :title="snapshot.meta.excerpt">「{{ snapshot.meta.excerpt }}」</p>
        <div class="save-actions">
          <button class="save-preview__open" aria-haspopup="dialog" @click="host.openSaveFolio()">打开观测留影簿 <span aria-hidden="true">›</span></button>
          <button :disabled="host.inTitleMenu()" @click="report(db.saveNow(),'当前进度已保存')">立即保存</button>
        </div>
      </div>
    </article>
  </template>
  <h3 class="sect"><b>档案维护</b><i>ARCHIVE</i></h3>
  <div v-if="!host.legacy" class="row save-maintenance">
    <svg class="row__mark" viewBox="0 0 24 24" aria-hidden="true"><path :d="MARK.depth"/></svg><span class="row__name">本机备份</span>
    <div class="save-actions"><button @click="backup">导出全部备份</button><button @click="file?.click()">导入备份</button>
      <input ref="file" type="file" accept=".json,application/json" hidden @change="importFile"></div>
  </div>
  <div class="row save-maintenance">
    <svg class="row__mark" viewBox="0 0 24 24" aria-hidden="true"><path :d="MARK.clock"/></svg><span class="row__name">观测重置</span>
    <div class="save-actions"><button class="row__restart" :disabled="!host.legacy && !snapshot.reset" @click="reset">重置本轮</button>
      <button v-if="!host.legacy" class="danger" @click="clearAll">清空全部记录</button></div>
  </div>
  <p v-if="message" class="sys-message save-message" role="status">{{ message }}</p>
</template>
