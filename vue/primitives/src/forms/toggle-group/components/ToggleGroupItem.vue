<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * One toggle of a `ToggleGroupRoot`, a `<button>` that is on while its
 * `value` is in the group's selection, with `data-state` (`on`/`off`) and
 * `data-disabled`. In a single-selection group it is a `radio`
 * (`aria-checked`), in a `multiple` one a toggle button (`aria-pressed`).
 * With the group's `name` it submits its value while on.
 */
export interface ToggleGroupItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The value this item stands for in the group's selection. */
  value: unknown;
  disabled?: boolean;
  /** The root's id. */
  id?: string;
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
import { useToggle } from '../../toggle/composables/useToggle';
import { injectToggleGroupContext } from '../composables/context';

const props = withDefaults(defineProps<ToggleGroupItemProps>(), {
  disabled: undefined,
  as: 'button',
});

const api = useToggle({
  group: injectToggleGroupContext(),
  value: () => props.value,
  disabled: () => props.disabled,
  id: () => props.id,
  nativeButton: () => props.as === 'button' || props.as === 'template',
});

defineExpose({ element: api.element });

const { root, input } = api.parts;
const { pressed, state, disabled: isDisabled, hasInput } = api;

// One root element in every mode but "template", so a parent's scoped styles reach it. The form
// input is inert inside the root; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :pressed="pressed" :state="state" :disabled="isDisabled" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <button v-else-if="as === 'button'" v-bind="root" :ref="root.ref">
    <slot :props="root" :pressed="pressed" :state="state" :disabled="isDisabled" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </button>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :pressed="pressed" :state="state" :disabled="isDisabled" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
