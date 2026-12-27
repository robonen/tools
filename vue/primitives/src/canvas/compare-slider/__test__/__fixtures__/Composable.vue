<script setup lang="ts">
import type { CompareSliderDirection, CompareSliderOrientation } from '../../composables/useCompareSlider';
import { shallowRef } from 'vue';
import {
  useCompareSlider,
  useCompareSliderAfter,
  useCompareSliderBefore,
  useCompareSliderDivider,
  useCompareSliderHandle,
} from '../../composables/useCompareSlider';

const props = withDefaults(defineProps<{
  defaultPosition?: number;
  orientation?: CompareSliderOrientation;
  dir?: CompareSliderDirection;
  inverted?: boolean;
  disabled?: boolean;
  hover?: boolean;
  name?: string;
}>(), {
  defaultPosition: 40,
  orientation: 'horizontal',
  dir: undefined,
  inverted: false,
  disabled: false,
  hover: false,
  name: undefined,
});

const committed = shallowRef<number | null>(null);

const slider = useCompareSlider({
  defaultPosition: () => props.defaultPosition,
  orientation: () => props.orientation,
  dir: () => props.dir,
  inverted: () => props.inverted,
  disabled: () => props.disabled,
  hover: () => props.hover,
  name: () => props.name,
  keyboardStep: 5,
  keyboardLargeStep: 10,
  onCommit: (val) => {
    committed.value = val;
  },
});

const beforeApi = useCompareSliderBefore({ slider });
const afterApi = useCompareSliderAfter({ slider });
const dividerApi = useCompareSliderDivider({ slider });
const handleApi = useCompareSliderHandle({ slider });

const { position, hasInput, parts: { root, input } } = slider;
const { parts: { before } } = beforeApi;
const { parts: { after } } = afterApi;
const { parts: { divider } } = dividerApi;
const { parts: { handle } } = handleApi;
</script>

<template>
  <form>
    <div v-bind="root" :ref="root.ref" class="compare-box" style="width: 200px; height: 100px;">
      <div v-bind="before" :ref="before.ref">
        Before
      </div>
      <div v-bind="after" :ref="after.ref">
        After
      </div>
      <span v-bind="divider" :ref="divider.ref" />
      <span v-bind="handle" :ref="handle.ref" style="top: 0; width: 16px; height: 16px;" />
      <input v-if="hasInput" v-bind="input" :ref="input.ref">
    </div>
    <output>{{ Math.round(position) }}</output>
    <span data-committed>{{ committed ?? '' }}</span>
  </form>
</template>
