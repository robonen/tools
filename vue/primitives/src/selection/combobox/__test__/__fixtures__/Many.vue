<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import {
  ComboboxAnchor,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxPortal,
  ComboboxRoot,
  ComboboxTrigger,
  ComboboxViewport,
} from '../../index';

const props = withDefaults(defineProps<{
  n?: number;
}>(), {
  n: 1,
});

const tick = shallowRef(0);

const options = computed(() => [
  { value: 'a', label: `Alpha ${tick.value}` },
  { value: 'b', label: `Beta ${tick.value}` },
]);

const selected = computed(() => (tick.value % 2 === 0 ? 'a' : 'b'));
</script>

<template>
  <div>
    <button type="button" data-flip @click="tick += 1">
      Flip
    </button>
    <ComboboxRoot
      v-for="i in props.n"
      :key="i"
      :model-value="selected"
      :items="options"
    >
      <ComboboxAnchor>
        <ComboboxInput :aria-label="`Combo ${i}`" />
        <ComboboxTrigger>▾</ComboboxTrigger>
      </ComboboxAnchor>
      <ComboboxPortal>
        <ComboboxContent>
          <ComboboxViewport>
            <ComboboxItem
              v-for="opt in options"
              :key="opt.value"
              :value="opt.value"
              :text-value="opt.label"
            >
              {{ opt.label }}
            </ComboboxItem>
          </ComboboxViewport>
        </ComboboxContent>
      </ComboboxPortal>
    </ComboboxRoot>
  </div>
</template>
