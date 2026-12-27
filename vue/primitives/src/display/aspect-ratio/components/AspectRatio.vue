<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Displays content within a fixed, responsive width-to-height ratio. The outer
 * wrapper grows to fill its container's width and derives its height from
 * `ratio`, while fallthrough attributes (`class`, `style`, `id`, ARIA, and
 * event listeners) and template refs land on the inner content element.
 */
export interface AspectRatioProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * Desired width-to-height ratio (e.g. `16 / 9`, `1`, `4 / 3`).
   * @default 1
   */
  ratio?: number;
  /**
   * The inner content element to render: a tag, a component, or `'template'`
   * to merge onto your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { useAspectRatio } from '../composables/useAspectRatio';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<AspectRatioProps>(), {
  as: 'div',
});

const attrs: Record<string, unknown> = useAttrs();

const api = useAspectRatio({
  ratio: () => props.ratio,
});

defineExpose({
  $el: api.element,
  element: api.element,
  wrapperElement: api.wrapperElement,
  ratio: api.ratio,
  aspect: api.aspect,
});

const { ratio: resolvedRatio, aspect } = api;
const { wrapper, content } = api.parts;

defineSlots<{
  default?: (props: {
    /** Bindings for the inner content element when `as="template"`. */
    props: PartBindings;
    /** Resolved positive width-to-height ratio in effect. */
    ratio: number;
    /** Height expressed as a percentage of width (`(1 / ratio) * 100`). */
    aspect: number;
  }) => unknown;
}>();
</script>

<template>
  <div v-bind="wrapper" :ref="wrapper.ref">
    <TemplateMerge v-if="as === 'template'" :part="(mergeProps(content, attrs) as PartBindings)">
      <slot :props="(mergeProps(content, attrs) as PartBindings)" :ratio="resolvedRatio" :aspect="aspect" />
    </TemplateMerge>
    <div v-else-if="as === 'div'" v-bind="mergeProps(content, attrs)" :ref="content.ref">
      <slot :props="(mergeProps(content, attrs) as PartBindings)" :ratio="resolvedRatio" :aspect="aspect" />
    </div>
    <component :is="as" v-else v-bind="mergeProps(content, attrs)" :ref="content.ref">
      <slot :props="(mergeProps(content, attrs) as PartBindings)" :ratio="resolvedRatio" :aspect="aspect" />
    </component>
  </div>
</template>
