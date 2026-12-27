<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * A caption for a form control. With `for` (the control's id), or wrapping the
 * control, a click focuses or toggles it and the text becomes its name. A
 * double click does not select the text.
 */
export interface LabelProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The id of the control it names. */
  for?: string;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'label'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useLabel } from '../composables/useLabel';

const props = withDefaults(defineProps<LabelProps>(), { as: 'label' });

const { parts: { root } } = useLabel({ for: () => props.for });
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" />
  </TemplateMerge>
  <label v-else-if="as === 'label'" v-bind="root">
    <slot :props="root" />
  </label>
  <component :is="as" v-else v-bind="root">
    <slot :props="root" />
  </component>
</template>
