<script setup lang="ts">
import type { AngleDialWrap } from '../../composables/useAngleDial';
import type { AngleDialSnap } from '../../composables/utils';
import { shallowRef } from 'vue';
import AngleDialRoot from '../../components/AngleDialRoot.vue';
import AngleDialThumb from '../../components/AngleDialThumb.vue';

withDefaults(defineProps<{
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
</script>

<template>
  <form>
    <AngleDialRoot
      v-slot="{ props: rootProps, value }"
      as="template"
      :default-value="defaultValue"
      :min="min"
      :max="max"
      :step="step"
      :large-step="largeStep"
      :wrap="wrap"
      :snap="snap"
      :disabled="disabled"
      :name="name"
      @value-commit="committed = $event"
    >
      <div
        v-bind="rootProps"
        :ref="rootProps.ref"
        class="dial-box mine-dial"
        style="width: 200px; height: 200px; position: relative;"
      >
        <AngleDialThumb v-slot="{ props: thumbProps }" as="template">
          <span v-bind="thumbProps" :ref="thumbProps.ref" class="mine-thumb" style="position: absolute; width: 16px; height: 16px;" />
        </AngleDialThumb>
        <output>{{ Math.round(value) }}</output>
      </div>
    </AngleDialRoot>
    <span data-committed>{{ committed ?? '' }}</span>
  </form>
</template>
