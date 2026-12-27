<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { LevelsHandleKind } from '../composables/utils';

/**
 * Editable numeric entry box bound to one levels `kind`, composing `NumberField`.
 */
export interface LevelsHandleValueProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Which handle this entry box edits. */
  kind: LevelsHandleKind;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import {
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldRoot,
} from '../../../forms/number-field';
import { injectLevelsContext } from '../composables/context';
import { LEVELS_HANDLE_LABELS, handleBounds } from '../composables/utils';

const props = withDefaults(defineProps<LevelsHandleValueProps>(), {
  as: 'div',
});

const levels = injectLevelsContext();
const fieldRef = useTemplateRef<InstanceType<typeof NumberFieldRoot>>('fieldRef');

const isGamma = computed(() => props.kind === 'gamma');
const handleNumber = computed(() =>
  isGamma.value ? levels.value.value.gamma : levels.value.value[props.kind]);
const fieldStep = computed(() =>
  isGamma.value ? levels.gammaStep.value : levels.step.value);
const bounds = computed(() =>
  handleBounds(props.kind, levels.value.value, levels.minGap.value));
const ariaLabel = computed(() => LEVELS_HANDLE_LABELS[props.kind]);

function onValueChange(next: number | null): void {
  if (next === null)
    return;
  levels.setHandle(props.kind, next, { reason: 'field', source: 'user' });
  levels.commit();
}

defineExpose({
  element: computed(() => fieldRef.value?.element ?? null),
});

defineSlots<{
  default?: (props: {
    value: number;
    min: number;
    max: number;
    step: number;
  }) => unknown;
}>();
</script>

<template>
  <NumberFieldRoot
    ref="fieldRef"
    :as="as"
    :model-value="handleNumber"
    :min="bounds.min"
    :max="bounds.max"
    :step="fieldStep"
    :disabled="levels.disabled.value"
    :data-kind="kind"
    @update:model-value="onValueChange"
  >
    <slot
      :value="handleNumber"
      :min="bounds.min"
      :max="bounds.max"
      :step="fieldStep"
    >
      <NumberFieldDecrement :aria-label="`Decrease ${ariaLabel}`" />
      <NumberFieldInput :aria-label="ariaLabel" />
      <NumberFieldIncrement :aria-label="`Increase ${ariaLabel}`" />
    </slot>
  </NumberFieldRoot>
</template>
