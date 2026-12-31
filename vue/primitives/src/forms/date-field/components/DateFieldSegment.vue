<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { DateFieldSegmentPart } from '../composables/useDateField';

/** Individual spinbutton or literal segment inside `DateFieldRoot`. */
export interface DateFieldSegmentProps extends /* @vue-ignore */ PrimitiveAttributes {
  part: DateFieldSegmentPart;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectDateFieldContext } from '../composables/context';
import { useDateFieldSegment } from '../composables/useDateField';

const props = withDefaults(defineProps<DateFieldSegmentProps>(), {
  as: 'span',
});

const field = injectDateFieldContext();
const api = useDateFieldSegment({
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
