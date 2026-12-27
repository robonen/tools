<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Shared accessible `<label>` for a `ColorFieldRoot` cluster. Publishes its
 * `id` into `ColorFieldContext` so descendant sliders, areas, and inputs
 * reference it via `aria-labelledby`.
 */
export interface ColorFieldLabelProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Override the generated label id. */
  id?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectColorFieldContext } from '../composables/context';
import { useColorFieldLabel } from '../composables/useColorField';

const props = withDefaults(defineProps<ColorFieldLabelProps>(), {
  as: 'label',
  id: undefined,
});

const field = injectColorFieldContext();
const api = useColorFieldLabel({
  field,
  id: () => props.id,
  nativeLabel: () => props.as === 'label' || props.as === 'template',
});

defineExpose({ element: api.element });

const { parts: { label } } = api;

defineSlots<{
  default?: (props: { props: typeof label.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="label">
    <slot :props="label" />
  </TemplateMerge>
  <label v-else-if="as === 'label'" v-bind="label" :ref="label.ref">
    <slot :props="label" />
  </label>
  <component :is="as" v-else v-bind="label" :ref="label.ref">
    <slot :props="label" />
  </component>
</template>
