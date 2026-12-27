<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import type { ColorAreaDirection } from '../../composables/useColorArea';
import ColorAreaRoot from '../../components/ColorAreaRoot.vue';
import ColorAreaThumb from '../../components/ColorAreaThumb.vue';

withDefaults(defineProps<{
  defaultValue?: HSVA;
  step?: number;
  largeStep?: number;
  dir?: ColorAreaDirection;
  disabled?: boolean;
  readonly?: boolean;
  name?: string;
}>(), {
  defaultValue: () => ({ h: 200, s: 0.6, v: 0.8, a: 1 }),
  step: 0.1,
  largeStep: 0.2,
  dir: undefined,
  disabled: false,
  readonly: false,
  name: undefined,
});
</script>

<template>
  <form aria-label="Color area form" @submit.prevent>
    <ColorAreaRoot
      v-slot="{ saturation, value, hue }"
      :default-value="defaultValue"
      :step="step"
      :large-step="largeStep"
      :dir="dir"
      :disabled="disabled"
      :readonly="readonly"
      :name="name"
      class="area-surface"
      style="position: relative; width: 200px; height: 150px;"
    >
      <ColorAreaThumb style="position: absolute; width: 12px; height: 12px;" />
      <output>{{ `${Math.round(hue)},${Math.round(saturation * 100)},${Math.round(value * 100)}` }}</output>
    </ColorAreaRoot>
  </form>
</template>
