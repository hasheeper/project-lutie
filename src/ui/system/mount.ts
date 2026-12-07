import { createApp } from 'vue';
import SystemPanel from './SystemPanel.vue';
import SaveFolio from './SaveFolio.vue';
import type { SystemHost } from './host';

export function mountSystemPanel(sheet: HTMLElement, host: SystemHost) {
  return createApp(SystemPanel, { sheet, host }).mount(sheet);
}

export function mountSaveFolio(root: HTMLElement, host: SystemHost) {
  return createApp(SaveFolio, { root, host }).mount(root);
}
