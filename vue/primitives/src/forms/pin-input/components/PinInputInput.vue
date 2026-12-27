<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * One cell of a pin input, at `index` (from `0`): an `<input>` holding one
 * character. Typing fills it and moves on, Backspace clears it (or the
 * previous one), arrows, Home and End move between cells, and a paste or an
 * autofilled code spreads from here. Named "Character n of m" ("Digit" for
 * numbers) unless given an `aria-label`.
 */
export interface PinInputInputProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The cell's position, from `0`. */
  index: number;
  /** Disables this cell alone; the arrow keys skip it. */
  disabled?: boolean;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own `<input>` (bind the slot's `props`).
   *
   * @default 'input'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectPinInputContext } from '../composables/context';
import { usePinInputCell } from '../composables/usePinInputCell';

const props = withDefaults(defineProps<PinInputInputProps>(), {
  disabled: undefined,
  as: 'input',
});

const { parts: { input }, char } = usePinInputCell({
  pin: injectPinInputContext(),
  index: () => props.index,
  disabled: () => props.disabled,
});
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="input">
    <slot :props="input" :char="char" />
  </TemplateMerge>
  <input v-else-if="as === 'input'" v-bind="input" :ref="input.ref">
  <component :is="as" v-else v-bind="input" :ref="input.ref" />
</template>
