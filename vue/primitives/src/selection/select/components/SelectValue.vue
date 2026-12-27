<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Displays the label(s) of the currently selected option(s) inside
 * `SelectTrigger`, or `placeholder` when empty.
 */
export interface SelectValueProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Text rendered when no option is selected. */
  placeholder?: string;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'span'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectSelectContext } from '../composables/context';
import { useSelectValue } from '../composables/useSelectTrigger';

const props = withDefaults(defineProps<SelectValueProps>(), {
  as: 'span',
});

const select = injectSelectContext();
const api = useSelectValue({
  select,
  placeholder: () => props.placeholder,
});

defineExpose({ element: api.element });
const { parts: { value: valuePart }, selectedLabels, displayText } = api;
const { value: currentVal } = select;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="valuePart">
    <slot :props="valuePart" :selected-label="selectedLabels" :model-value="currentVal">
      <span>{{ displayText }}</span>
    </slot>
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="valuePart" :ref="valuePart.ref">
    <slot :props="valuePart" :selected-label="selectedLabels" :model-value="currentVal">
      {{ displayText }}
    </slot>
  </span>
  <component :is="as" v-else v-bind="valuePart" :ref="valuePart.ref">
    <slot :props="valuePart" :selected-label="selectedLabels" :model-value="currentVal">
      {{ displayText }}
    </slot>
  </component>
</template>
