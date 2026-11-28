<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import type { SystemHost } from './host';
import type { LevelRow } from './pages';

const props = defineProps<{ row: LevelRow; live: boolean; createLevel: SystemHost['createLevel'] }>();
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const held = ref(false);
const value = ref(props.row.value);
const thumb = ref('');
const reading = computed(() => props.row.read?.(value.value) ?? [Math.round(value.value * 100), '%']);
let channel: ReturnType<SystemHost['createLevel']>;

onMounted(() => {
  channel = props.createLevel(canvas.value!, props.row.track);
  thumb.value = channel.place(value.value);
  channel.setLive(props.live);
});
watch(() => props.live, on => channel.setLive(on));
onBeforeUnmount(() => channel.dispose());

function setLevel(next: number) {
  value.value = Math.max(0, Math.min(1, next));
  thumb.value = channel.place(value.value);
  props.row.apply?.(value.value);
}

function fromPointer(event: PointerEvent) {
  const el = event.currentTarget as HTMLElement;
  if (!el.hasPointerCapture(event.pointerId)) return;
  const box = el.getBoundingClientRect();
  setLevel(channel.valueAt((event.clientX - box.left) / box.width));
}

function grab(event: PointerEvent) {
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  held.value = true;
  fromPointer(event);
}

const steps: Record<string, number> = {
  ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, Home: -1, End: 1,
};
function onKey(event: KeyboardEvent) {
  const step = steps[event.key];
  if (!step) return;
  event.preventDefault();
  setLevel(Math.round((value.value + step) * 20) / 20);
}
</script>

<template>
  <div class="level" :class="{ 'is-held': held }" tabindex="0" role="slider"
    :aria-label="row.zh" aria-valuemin="0" aria-valuemax="100"
    :aria-valuenow="Math.round(value * 100)" :aria-valuetext="reading.join(' ')"
    @pointerdown="grab" @pointermove="fromPointer" @pointerup="held = false"
    @pointercancel="held = false" @keydown="onKey">
    <canvas ref="canvas" class="level__liquid" aria-hidden="true"></canvas>
    <i class="level__thumb glass" data-glass="thumb" :style="{ translate: thumb }"></i>
  </div>
  <output class="row__value"><b class="num">{{ reading[0] }}</b><i>{{ reading[1] }}</i></output>
</template>
