<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Optional linear-gradient angle control composing `AngleDialRoot` + `AngleDialThumb`.
 */
export interface GradientEditorAngleProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Min angle in degrees. @default 0 */
  min?: number;
  /** Max angle in degrees. @default 360 */
  max?: number;
  /** Step granularity in degrees. @default 1 */
  step?: number;
  /** Large step (`Shift+Arrow` / `PageUp` / `PageDown`) in degrees. @default 15 */
  largeStep?: number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { AngleDialRoot, AngleDialThumb } from '../../angle-dial';
import { injectGradientEditorContext } from '../composables/context';

const props = withDefaults(defineProps<GradientEditorAngleProps>(), {
  as: 'div',
  min: 0,
  max: 360,
  step: 1,
  largeStep: 15,
});

const editor = injectGradientEditorContext();
const dialRef = useTemplateRef<InstanceType<typeof AngleDialRoot>>('dial');

const isLinear = computed(() => editor.type.value === 'linear');
const currentAngle = computed(() => editor.angle.value);

function onAngleUpdate(next: number): void {
  editor.setAngle(next);
}

defineExpose({
  element: computed(() => dialRef.value?.element ?? null),
});

defineSlots<{
  default?: (props: { props: Record<string, unknown>; angle: number }) => unknown;
}>();
</script>

<template>
  <AngleDialRoot
    v-if="isLinear"
    ref="dial"
    v-slot="{ props: dialProps }"
    :as="as"
    :value="currentAngle"
    :min="props.min"
    :max="props.max"
    :step="props.step"
    :large-step="props.largeStep"
    :disabled="editor.disabled.value"
    :dir="editor.direction.value"
    @update:value="onAngleUpdate"
  >
    <slot :props="dialProps" :angle="currentAngle">
      <AngleDialThumb aria-label="Gradient angle" />
    </slot>
  </AngleDialRoot>
</template>
