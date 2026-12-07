<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue';
import type { SystemHost } from './host';
import type { ChoiceRow } from './pages';

const props = defineProps<{ row: ChoiceRow; shape: SystemHost['lobes'] }>();
const selected = ref(props.row.value);
const bead = useTemplateRef<HTMLElement>('bead');

watch(() => props.row.value, v => { selected.value = v; });
async function select(index: number) {
  if (index === selected.value) return;
  if (await props.row.apply?.(index) === false) return;
  selected.value = index;
  const el = bead.value!;
  el.classList.remove('is-passing');
  void el.offsetWidth;
  el.classList.add('is-passing');
}
</script>

<template>
  <div class="row__ctl">
    <div class="lobes glass" data-glass="lobes2" role="radiogroup" :aria-label="row.zh">
      <i ref="bead" class="lobes__bead" :style="{ translate: (shape.lobes[selected] - shape.bead) + 'px 0' }"></i>
      <button v-for="(option, i) in row.options" :key="option" type="button" role="radio"
        :style="{ left: (shape.lobes[i] - shape.span / 2) + 'px', width: shape.span + 'px' }"
        :aria-checked="i === selected" @click="select(i)">{{ option }}</button>
    </div>
  </div>
</template>
