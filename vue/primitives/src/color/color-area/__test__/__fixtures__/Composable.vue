<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import type { ColorAreaDirection } from '../../composables/useColorArea';
import { shallowRef } from 'vue';
import { useColorArea, useColorAreaThumb } from '../../composables/useColorArea';

const props = withDefaults(defineProps<{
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

const color = shallowRef<HSVA>(props.defaultValue);

const area = useColorArea({
  defaultValue: props.defaultValue,
  step: () => props.step,
  largeStep: () => props.largeStep,
  dir: () => props.dir,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  name: () => props.name,
  onChange: (next) => {
    color.value = next;
  },
});

const { saturation, value, hue, hasInput, parts: { root, input } } = area;
const { parts: { thumb } } = useColorAreaThumb({ area });
</script>

<template>
  <form aria-label="Color area form" @submit.prevent>
    <div
      v-bind="root"
      :ref="root.ref"
      class="area-surface"
      style="position: relative; width: 200px; height: 150px;"
    >
      <span
        v-bind="thumb"
        :ref="thumb.ref"
        style="position: absolute; width: 12px; height: 12px;"
      />
      <input v-if="hasInput" v-bind="input" :ref="input.ref">
    </div>
    <output>{{ `${Math.round(hue)},${Math.round(saturation * 100)},${Math.round(value * 100)}` }}</output>
  </form>
</template>
