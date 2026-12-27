<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Presentational color preview swatch (`role="img"` unless `decorative` is
 * `true`, where `aria-hidden="true"` is applied).
 */
export interface ColorFieldSwatchProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Hide the swatch from assistive technology (`aria-hidden="true"`). @default false */
  decorative?: boolean;
  /** Override the accessible label (defaults to `#rrggbbaa`). */
  label?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectColorFieldContext } from '../composables/context';
import { useColorFieldSwatch } from '../composables/useColorField';

const props = withDefaults(defineProps<ColorFieldSwatchProps>(), {
  as: 'span',
  decorative: false,
  label: undefined,
});

const field = injectColorFieldContext();
const api = useColorFieldSwatch({
  field,
  decorative: () => props.decorative,
  label: () => props.label,
});

defineExpose({ element: api.element });

const { background, accessibleLabel, parts: { swatch } } = api;

defineSlots<{
  default?: (props: {
    props: typeof swatch.value;
    background: string;
    label: string;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="swatch">
    <slot :props="swatch" :background="background" :label="accessibleLabel" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="swatch" :ref="swatch.ref">
    <slot :props="swatch" :background="background" :label="accessibleLabel" />
  </span>
  <component :is="as" v-else v-bind="swatch" :ref="swatch.ref">
    <slot :props="swatch" :background="background" :label="accessibleLabel" />
  </component>
</template>
