<script setup lang="ts">
const props = defineProps<{
  label: string; prefix: string; current: number;
  pages: readonly { zh: string; en?: string; key?: string }[];
  positions: [number, number, number][]; marks: string[]; disabled?: number;
}>();
const emit = defineEmits<{ select: [index: number] }>();
function navigate(event: KeyboardEvent, index: number) {
  const available = props.pages.map((_, i) => i).filter(i => i !== props.disabled);
  const offset = ['ArrowDown','ArrowRight'].includes(event.key) ? 1 : ['ArrowUp','ArrowLeft'].includes(event.key) ? -1 : 0;
  let next: number;
  if (offset) next = available[(available.indexOf(index) + offset + available.length) % available.length];
  else if (event.key === 'Home') next = available[0];
  else if (event.key === 'End') next = available[available.length - 1];
  else return;
  event.preventDefault();
  const tab = event.currentTarget as HTMLElement;
  tab.parentElement?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();
  emit('select', next);
}
</script>

<template>
  <nav class="sheet__nav" role="tablist" aria-orientation="vertical" :aria-label="label">
    <template v-for="([x,y,r], i) in positions" :key="i">
      <button type="button" class="w bubble nav glass" role="tab" :data-glass="prefix+i"
        :data-folio-mode="pages[i].key" :disabled="disabled === i" :tabindex="current === i ? 0 : -1"
        :aria-label="[pages[i].zh,pages[i].en].filter(Boolean).join(' ')" :aria-selected="current === i"
        :class="{ 'is-active': current === i }" @click="emit('select',i)" @keydown="navigate($event,i)"
        :style="{left:x-r-2+'px',top:y-r-2+'px','--cx':r+2+'px','--cy':r+2+'px','--bob':-i*2.3+'s','--i':i}">
        <svg class="bubble__icon is-glyph" viewBox="0 0 24 24" aria-hidden="true" v-html="marks[i]"></svg>
      </button>
      <span class="nav__label" aria-hidden="true" :class="{ 'is-active': current === i, 'is-disabled': disabled === i }"
        :style="{left:x+r+15+'px',top:y+'px'}" @click="disabled !== i && emit('select',i)">
        <b>{{ pages[i].zh }}</b><i v-if="pages[i].en">{{ pages[i].en }}</i>
      </span>
    </template>
  </nav>
</template>
