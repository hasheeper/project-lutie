import { createApp } from 'vue';
import SystemPanel from './SystemPanel.vue';
import type { SystemHost } from './host';

export function mountSystemPanel(sheet: HTMLElement, host: SystemHost) {
  return createApp(SystemPanel, { sheet, host }).mount(sheet);
}
