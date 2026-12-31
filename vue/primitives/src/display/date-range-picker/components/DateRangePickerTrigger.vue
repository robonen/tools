<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Button toggling the popup calendar inside `DateRangePickerRoot`. */
export interface DateRangePickerTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectDateRangePickerContext } from '../composables/context';

withDefaults(defineProps<DateRangePickerTriggerProps>(), { as: 'button' });
const api = injectDateRangePickerContext();
const { trigger } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" :open="api.open.value" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" :open="api.open.value" />
  </button>
  <component :is="as" v-else v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" :open="api.open.value" />
  </component>
</template>
