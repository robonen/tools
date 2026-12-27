<script lang="ts">
import type { ColorFormat } from '../../../color/color-field';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { GradientStop } from '../composables/utils';

/**
 * Optional color editor composing `ColorFieldRoot` bridged to the selected stop.
 */
export interface GradientEditorColorEditorProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Serialization format written back to the stop's `color`. @default 'rgba' */
  format?: ColorFormat;
}
</script>

<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import { computed, useTemplateRef } from 'vue';
import { ColorFieldRoot } from '../../../color/color-field';
import { injectGradientEditorContext } from '../composables/context';

const props = withDefaults(defineProps<GradientEditorColorEditorProps>(), {
  as: 'div',
  format: 'rgba',
});

const editor = injectGradientEditorContext();
const fieldRef = useTemplateRef<InstanceType<typeof ColorFieldRoot>>('field');

const selectedStop = computed<GradientStop | null>(() => {
  const id = editor.selectedId.value;
  if (id === null)
    return null;
  return editor.stopIndex.value.get(id)?.stop ?? null;
});

function onColorUpdate(value: HSVA | string | null): void {
  const id = editor.selectedId.value;
  if (id === null || typeof value !== 'string')
    return;
  editor.updateStop(id, { color: value });
}

defineExpose({
  element: computed(() => fieldRef.value?.element ?? null),
});
</script>

<template>
  <ColorFieldRoot
    v-if="selectedStop"
    ref="field"
    v-slot="slotProps"
    :as="as"
    :model-value="selectedStop.color"
    :format="props.format"
    :disabled="editor.disabled.value"
    @update:model-value="onColorUpdate"
  >
    <slot v-bind="slotProps" :stop="selectedStop" />
  </ColorFieldRoot>
</template>
