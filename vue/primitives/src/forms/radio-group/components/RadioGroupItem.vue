<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { RadioAction } from '../composables/useRadio';

/**
 * One option of a `RadioGroupRoot`: a `<button role="radio">` that is checked
 * while its `value` is the group's value, with `data-state`
 * (`checked`/`unchecked`) and `data-disabled`. A click or Space checks it;
 * Enter does not (WAI-ARIA). Put a `RadioGroupIndicator` inside for the dot.
 */
export interface RadioGroupItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The value this item stands for. */
  value: unknown;
  disabled?: boolean;
  /** The root's id; a `<label for>` with it names and checks the item. */
  id?: string;
  /** Extra key bindings (Space checks; Enter does nothing unless bound); `null` removes one. */
  keymap?: Keymap<RadioAction>;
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
import { injectRadioGroupContext, provideRadioContext } from '../composables/context';
import { useRadio } from '../composables/useRadio';

const props = withDefaults(defineProps<RadioGroupItemProps>(), {
  disabled: undefined,
  as: 'button',
});

const api = useRadio({
  group: injectRadioGroupContext(),
  value: () => props.value,
  disabled: () => props.disabled,
  id: () => props.id,
  keymap: () => props.keymap,
  nativeButton: () => props.as === 'button' || props.as === 'template',
});

provideRadioContext(api);
defineExpose({ element: api.element });

const { root, input } = api.parts;
const { checked, state, disabled: isDisabled, hasInput } = api;

// One root element in every mode but "template", so a parent's scoped styles reach it. The form
// input is inert inside the root; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :checked="checked" :state="state" :disabled="isDisabled" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <button v-else-if="as === 'button'" v-bind="root" :ref="root.ref">
    <slot :props="root" :checked="checked" :state="state" :disabled="isDisabled" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </button>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :checked="checked" :state="state" :disabled="isDisabled" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
