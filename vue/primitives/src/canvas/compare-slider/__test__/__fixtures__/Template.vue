<script setup lang="ts">
import type { CompareSliderDirection, CompareSliderOrientation } from '../../composables/useCompareSlider';
import { shallowRef } from 'vue';
import CompareSliderAfter from '../../components/CompareSliderAfter.vue';
import CompareSliderBefore from '../../components/CompareSliderBefore.vue';
import CompareSliderDivider from '../../components/CompareSliderDivider.vue';
import CompareSliderHandle from '../../components/CompareSliderHandle.vue';
import CompareSliderRoot from '../../components/CompareSliderRoot.vue';

withDefaults(defineProps<{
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
</script>

<template>
  <form>
    <CompareSliderRoot
      v-slot="{ props: rootProps, position }"
      as="template"
      :default-position="defaultPosition"
      :orientation="orientation"
      :dir="dir"
      :inverted="inverted"
      :disabled="disabled"
      :hover="hover"
      :name="name"
      :keyboard-step="5"
      :keyboard-large-step="10"
      @position-commit="committed = $event"
    >
      <div
        v-bind="rootProps"
        :ref="rootProps.ref"
        class="compare-box mine-root"
        style="width: 200px; height: 100px;"
      >
        <CompareSliderBefore v-slot="{ props: beforeProps }" as="template">
          <div v-bind="beforeProps" :ref="beforeProps.ref" class="mine-before">
            Before
          </div>
        </CompareSliderBefore>
        <CompareSliderAfter v-slot="{ props: afterProps }" as="template">
          <div v-bind="afterProps" :ref="afterProps.ref" class="mine-after">
            After
          </div>
        </CompareSliderAfter>
        <CompareSliderDivider v-slot="{ props: divProps }" as="template">
          <span v-bind="divProps" :ref="divProps.ref" class="mine-divider" />
        </CompareSliderDivider>
        <CompareSliderHandle v-slot="{ props: handleProps }" as="template">
          <span v-bind="handleProps" :ref="handleProps.ref" class="mine-handle" style="top: 0; width: 16px; height: 16px;" />
        </CompareSliderHandle>
        <output>{{ Math.round(position) }}</output>
      </div>
    </CompareSliderRoot>
    <span data-committed>{{ committed ?? '' }}</span>
  </form>
</template>
