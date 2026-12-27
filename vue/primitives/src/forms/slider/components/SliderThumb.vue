<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * A handle of the slider (`role="slider"`), one per value, in the order of
 * the values. Arrow keys step it, Shift+Arrow and PageUp/PageDown by
 * `largeStep` steps, Home/End move it to the ends. Positioned with `left`
 * (`right` in `rtl`, `bottom` when vertical) in percent: give it `position:
 * absolute` and center it with a transform. Name it with `aria-label`;
 * without one, the thumbs of a range are "Minimum" and "Maximum".
 */
export interface SliderThumbProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'span'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectSliderContext } from '../composables/context';
import { useSliderThumb } from '../composables/useSliderThumb';

const { as = 'span' } = defineProps<SliderThumbProps>();
const attrs = useAttrs();

const api = useSliderThumb({
  slider: injectSliderContext(),
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
});

defineExpose({ element: api.element });

const { thumb, input } = api.parts;
const { value, percent, index, hasInput } = api;

// One root element in every mode but "template", so a parent's scoped styles reach it. The form
// input is inert inside the thumb; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="thumb">
      <slot :props="thumb" :value="value" :percent="percent" :index="index" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <span v-else-if="as === 'span'" v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :value="value" :percent="percent" :index="index" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </span>
  <component :is="as" v-else v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :value="value" :percent="percent" :index="index" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
