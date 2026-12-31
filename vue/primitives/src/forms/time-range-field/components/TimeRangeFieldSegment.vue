<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { TimeFieldSegmentPart } from '../../time-field/composables/time';
import type { TimeRangeFieldSide } from '../composables/useTimeRangeField';

/** Individual start/end time segment inside `TimeRangeFieldRoot`. */
export interface TimeRangeFieldSegmentProps extends /* @vue-ignore */ PrimitiveAttributes {
  type: TimeRangeFieldSide;
  part: TimeFieldSegmentPart;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectTimeRangeFieldContext } from '../composables/context';
import { useTimeRangeFieldSegment } from '../composables/useTimeRangeField';

const props = withDefaults(defineProps<TimeRangeFieldSegmentProps>(), {
  as: 'span',
});

const field = injectTimeRangeFieldContext();
const api = useTimeRangeFieldSegment({
  field,
  type: () => props.type,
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
