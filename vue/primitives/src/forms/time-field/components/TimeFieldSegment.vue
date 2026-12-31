<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { TimeFieldSegmentPart } from '../composables/time';

/**
 * Individual editable spinbutton or literal separator inside a `TimeFieldRoot`.
 */
export interface TimeFieldSegmentProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Segment type (`'hour' | 'minute' | 'second' | 'dayPeriod' | 'literal'`). */
  part: TimeFieldSegmentPart;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectTimeFieldContext } from '../composables/context';
import { useTimeFieldSegment } from '../composables/useTimeField';

const props = withDefaults(defineProps<TimeFieldSegmentProps>(), {
  as: 'span',
});

const field = injectTimeFieldContext();
const api = useTimeFieldSegment({
  field,
  part: () => props.part,
});

defineExpose({ element: api.element });
const { segment } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="segment">
    <slot :props="segment" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="segment" :ref="segment.ref">
    <slot :props="segment" />
  </span>
  <component :is="as" v-else v-bind="segment" :ref="segment.ref">
    <slot :props="segment" />
  </component>
</template>
