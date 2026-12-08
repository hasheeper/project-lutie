import { nextTick, onBeforeUnmount, onMounted } from 'vue';
import type { SystemHost } from './host';

/** The two films share one keyboard boundary with their corner entries. A
 * confirmation temporarily owns focus and Escape independently of the film. */
export function useSheet(host: SystemHost, root: HTMLElement, options: {
  mode: 'system' | 'folio'; entry: string; label: string; faces: number;
  returnMode?(): string; toggle(): void; escape(): void; active(on: boolean): void; warm(index: number): void;
}) {
  const entry = host.stage.querySelector<HTMLButtonElement>(options.entry)!;
  const label = entry.querySelector<HTMLElement>('.bubble__label')!;
  let nextFace = 0, timer = 0, idle = 0;
  function scheduleFace() {
    clearTimeout(timer);
    window.cancelIdleCallback?.(idle);
    if (nextFace === options.faces || host.inTitleMenu() || host.stage.dataset.modal || host.store.get('mode') !== 'observe') return;
    timer = window.setTimeout(() => {
      const warm = () => { options.warm(nextFace++); scheduleFace(); };
      if (window.requestIdleCallback) idle = window.requestIdleCallback(warm);
      else warm();
    }, 1100);
  }
  function onKey(event: KeyboardEvent) {
    if (host.store.get('mode') !== options.mode || host.stage.dataset.modal || event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) options.escape();
    } else if (event.key === 'Tab') {
      const candidates = [...root.querySelectorAll<HTMLElement>('button,input,textarea,select,[tabindex],summary'),
        ...host.stage.querySelectorAll<HTMLElement>('#folioEntry,#sysEntry')];
      const controls = candidates.filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') &&
        el.checkVisibility({visibilityProperty:true}));
      const index = controls.indexOf(document.activeElement as HTMLElement);
      if (!controls.length) return;
      const next = index < 0 ? (event.shiftKey ? controls.length - 1 : 0)
        : (index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
      event.preventDefault();
      controls[next].focus({preventScroll:true});
    }
  }
  const changes = new MutationObserver(scheduleFace);
  let unsubscribe: () => void;
  onMounted(() => {
    unsubscribe = host.store.on('mode', mode => {
      const on = mode === options.mode;
      root.inert = !on;
      root.setAttribute('aria-hidden', String(!on));
      entry.setAttribute('aria-expanded', String(on));
      label.textContent = on ? (host.inTitleMenu() ? '返回标题' : '关闭') : options.label;
      entry.setAttribute('aria-label', label.textContent);
      options.active(on);
      if (on) nextTick(() => root.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({preventScroll:true}));
    });
    entry.addEventListener('click', options.toggle);
    window.addEventListener('keydown', onKey, true);
    changes.observe(host.stage, {attributes:true, attributeFilter:['data-title','data-mode','data-modal']});
    scheduleFace();
  });
  onBeforeUnmount(() => {
    unsubscribe();
    entry.removeEventListener('click', options.toggle);
    window.removeEventListener('keydown', onKey, true);
    changes.disconnect();
    clearTimeout(timer);
    window.cancelIdleCallback?.(idle);
  });
  return () => {
    if (host.store.get('mode') !== options.mode) return;
    if (!host.inTitleMenu()) entry.focus({preventScroll:true});
    host.store.set('mode',options.returnMode?.() ?? 'observe');
  };
}
