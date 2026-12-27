<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { ProgressState } from '../composables/context';
import type { ProgressLabelFormatter } from '../composables/useProgress';

/**
 * Accessible `role="progressbar"` root: validates and clamps `modelValue` and
 * `max`, wires `aria-valuemin`/`aria-valuemax`/`aria-valuenow`/`aria-valuetext`
 * and `aria-label` (`accessibleLabel`), and provides progress state to
 * `ProgressIndicator`.
 */
export interface ProgressRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled value (`null` denotes indeterminate). */
  modelValue?: number | null;
  /** Initial uncontrolled value (`null` by default). */
  defaultValue?: number | null;
  /** Maximum value (`> 0`, two-way via `v-model:max`). @default 100 */
  max?: number;
  /** Initial uncontrolled maximum value. @default 100 */
  defaultMax?: number;
  /** Builds `aria-valuetext` from `(value, max)`. */
  getValueLabel?: ProgressLabelFormatter;
  /** Alias of `getValueLabel` feeding `aria-valuetext`. */
  getValueText?: ProgressLabelFormatter;
  /** Accessible name rendered as `aria-label` (string or `(value, max) => string | undefined`). */
  accessibleLabel?: string | ProgressLabelFormatter;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'div'
   */
  as?: string | Component;
}

export interface ProgressRootEmits {
  /** Emitted when the value changes programmatically. */
  'update:modelValue': [value: number | null];
  /** Emitted when the maximum changes programmatically. */
  'update:max': [value: number];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideProgressContext } from '../composables/context';
import { useProgress } from '../composables/useProgress';

const props = withDefaults(defineProps<ProgressRootProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  max: undefined,
  defaultMax: undefined,
  as: 'div',
});

const emit = defineEmits<ProgressRootEmits>();

const api = useProgress({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  max: () => props.max,
  defaultMax: props.defaultMax,
  getValueLabel: props.getValueLabel,
  getValueText: props.getValueText,
  accessibleLabel: () => props.accessibleLabel,
  onChange: val => emit('update:modelValue', val),
  onMaxChange: m => emit('update:max', m),
});

provideProgressContext(api);

defineExpose({
  $el: api.element,
  element: api.element,
  value: api.value,
  max: api.max,
  state: api.state,
  progress: api.progress,
  percentage: api.percentage,
  setValue: api.setValue,
  setMax: api.setMax,
});

const { value, max: resolvedMax, state, progress, percentage, valueText } = api;
const { root } = api.parts;

defineSlots<{
  default?: (props: {
    props: PartBindings;
    value: number | null;
    max: number;
    state: ProgressState;
    progress: number | null;
    percentage: number | null;
    valueText: string | undefined;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :value="value"
      :max="resolvedMax"
      :state="state"
      :progress="progress"
      :percentage="percentage"
      :value-text="valueText"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :value="value"
      :max="resolvedMax"
      :state="state"
      :progress="progress"
      :percentage="percentage"
      :value-text="valueText"
    />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :value="value"
      :max="resolvedMax"
      :state="state"
      :progress="progress"
      :percentage="percentage"
      :value-text="valueText"
    />
  </component>
</template>
