<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * A button that decreases the value by one step; held, it repeats. Out of the
 * tab order (the input is the control), named "Decrease" unless given an
 * `aria-label`, and disabled at `min`, while the field is disabled or
 * readonly, or with its own `disabled`. `data-pressed` is set while held.
 */
export interface NumberFieldDecrementProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Disables this button alone. */
  disabled?: boolean;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'button'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectNumberFieldContext } from '../composables/context';
import { useNumberFieldStepper } from '../composables/useNumberFieldStepper';

const props = withDefaults(defineProps<NumberFieldDecrementProps>(), {
  disabled: undefined,
  as: 'button',
});

const { parts: { button }, pressed } = useNumberFieldStepper({
  field: injectNumberFieldContext(),
  direction: -1,
  disabled: () => props.disabled,
});
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="button">
    <slot :props="button" :pressed="pressed" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="button">
    <slot :props="button" :pressed="pressed" />
  </button>
  <component :is="as" v-else v-bind="button">
    <slot :props="button" :pressed="pressed" />
  </component>
</template>
