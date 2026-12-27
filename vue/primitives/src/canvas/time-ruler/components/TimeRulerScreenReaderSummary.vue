<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TimeRulerSummaryView } from '../composables/useTimeRuler';

/**
 * Visually-hidden `role="status"` / `aria-live="polite"` announcer for settled visible time range.
 */
export interface TimeRulerScreenReaderSummaryProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Debounce before announcing in ms. @default 400 */
  settleDelay?: number;
  /** Custom summary formatter. */
  formatMessage?: (view: TimeRulerSummaryView) => string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectTimeRulerContext } from '../composables/context';
import { useTimeRulerScreenReaderSummary } from '../composables/useTimeRuler';

const props = withDefaults(defineProps<TimeRulerScreenReaderSummaryProps>(), {
  as: 'div',
  settleDelay: undefined,
  formatMessage: undefined,
});

const ruler = injectTimeRulerContext();
const api = useTimeRulerScreenReaderSummary({
  ruler,
  settleDelay: () => props.settleDelay,
  formatMessage: () => props.formatMessage,
});

defineExpose({ element: api.element });

const { message, parts: { summary } } = api;

defineSlots<{
  default?: (props: { props: typeof summary.value; message: string }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="summary">
    <slot :props="summary" :message="message" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="summary" :ref="summary.ref">
    <slot :props="summary" :message="message">{{ message }}</slot>
  </div>
  <component :is="as" v-else v-bind="summary" :ref="summary.ref">
    <slot :props="summary" :message="message">{{ message }}</slot>
  </component>
</template>
