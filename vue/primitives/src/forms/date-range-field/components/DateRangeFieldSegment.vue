<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { DateFieldSegmentPart } from '../../date-field/composables/useDateField';
import type { DateRangeFieldSide } from '../composables/useDateRangeField';

/** Individual start/end date segment inside `DateRangeFieldRoot`. */
export interface DateRangeFieldSegmentProps extends /* @vue-ignore */ PrimitiveAttributes {
  type: DateRangeFieldSide;
  part: DateFieldSegmentPart;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectDateRangeFieldContext } from '../composables/context';
import { useDateRangeFieldSegment } from '../composables/useDateRangeField';

const props = withDefaults(defineProps<DateRangeFieldSegmentProps>(), {
  as: 'span',
});

const field = injectDateRangeFieldContext();
const api = useDateRangeFieldSegment({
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
