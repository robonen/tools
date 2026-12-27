<script setup lang="ts">
import type { AngleDialWrap } from '../../composables/useAngleDial';
import type { AngleDialSnap } from '../../composables/utils';
import { shallowRef } from 'vue';
import { useAngleDial, useAngleDialThumb } from '../../composables/useAngleDial';

const props = withDefaults(defineProps<{
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  wrap?: AngleDialWrap;
  snap?: AngleDialSnap;
  disabled?: boolean;
  name?: string;
}>(), {
  defaultValue: 45,
  min: 0,
  max: 360,
  step: 5,
  largeStep: 15,
  wrap: 'wrap',
  snap: undefined,
  disabled: false,
  name: undefined,
});

const committed = shallowRef<number | null>(null);

const dial = useAngleDial({
  defaultValue: () => props.defaultValue,
  min: () => props.min,
  max: () => props.max,
  step: () => props.step,
  largeStep: () => props.largeStep,
  wrap: () => props.wrap,
  snap: () => props.snap,
  disabled: () => props.disabled,
  name: () => props.name,
  onCommit: (val) => {
    committed.value = val;
  },
});

const thumbApi = useAngleDialThumb({ dial });
const { value, hasInput, parts: { root, input } } = dial;
const { parts: { thumb } } = thumbApi;
</script>

<template>
  <form>
    <div v-bind="root" :ref="root.ref" class="dial-box" style="width: 200px; height: 200px; position: relative;">
      <span v-bind="thumb" :ref="thumb.ref" style="position: absolute; width: 16px; height: 16px;" />
      <input v-if="hasInput" v-bind="input" :ref="input.ref">
    </div>
    <output>{{ Math.round(value) }}</output>
    <span data-committed>{{ committed ?? '' }}</span>
  </form>
</template>
