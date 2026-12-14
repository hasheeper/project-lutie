import { onBeforeUnmount, ref } from 'vue';
import { backupName } from '../../browser/store-v3';
import type { Slot } from '../../browser/store-v3';
import type { SystemHost } from './host';

const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23',
});
export const dateLabel = (at: number | null) => at === null ? '尚未封存' : dateFormat.format(at);
export const pad = (n: number) => String(n).padStart(2,'0');
export const hydration = { brim:'充盈', steady:'平稳', parched:'干涩', critical:'将竭' };
export function summary(meta: Slot['meta'], host: SystemHost) {
  return '第 ' + meta.runIndex + ' 周目 · CYCLE ' + pad(meta.cycle) + ' · ' +
    (meta.placeLabel ?? host.resolveScene(meta.locationKey).place) + ' · ' + (meta.phaseLabel ?? meta.seasonTitle);
}

export function useSaveTools(host: SystemHost, cancel: string) {
  const db = host.records, message = ref(''), revision = ref(0);
  const file = ref<HTMLInputElement | null>(null);
  onBeforeUnmount(db.onRecordsChanged(() => { revision.value++; }));
  function report(ok: boolean, text: string) {
    message.value = ok ? text : '写入失败，原记录已保留。请检查本机存储空间。';
  }
  const ask = (title: string, note: string, accept: string, warning = false) =>
    host.confirm({title,note,accept,warning,cancel});
  function backup() {
    try { host.download(db.exportBackup(),backupName()); message.value = '观测备份已导出'; }
    catch (error) { message.value = error instanceof Error ? error.message : '无法导出备份'; }
  }
  async function importFile() {
    const input = file.value, source = input?.files?.[0];
    if (!input || !source) return;
    input.value = '';
    try {
      const text = await source.text();
      host.validateBackup(text);
      if (!input.isConnected || input.parentElement?.closest('[hidden],[inert],[aria-hidden="true"]')) return;
      if (!await ask('导入观测备份？','自动档与手动留影将由备份替换，静置柜与历代档案合并保留。','导入备份',true)) return;
      const ok = host.restore(() => db.importBackup(text));
      report(ok,'备份已导入');
      if (ok) host.enterLoaded();
    } catch (error) { message.value = '无法导入 · ' + (error instanceof Error ? error.message : String(error)); }
  }
  return { db, revision, message, file, report, ask, backup, importFile };
}
