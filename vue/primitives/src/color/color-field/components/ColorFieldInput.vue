<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { ColorFormat } from '../composables/context';

/**
 * Editable text `<input>` bound to the surrounding `ColorFieldRoot` color.
 * Marks `aria-invalid` / `data-invalid` on unparseable drafts without
 * overwriting the canonical color, and snaps back to the formatted canonical
 * string on blur.
 */
export interface ColorFieldInputProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Color string format displayed in the text input. @default 'hex' */
  format?: Exclude<ColorFormat, 'hsva'>;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectColorFieldContext } from '../composables/context';
import { useColorFieldInput } from '../composables/useColorField';

const props = withDefaults(defineProps<ColorFieldInputProps>(), {
  as: 'input',
  format: undefined,
});

const attrs = useAttrs();
const field = injectColorFieldContext();
const api = useColorFieldInput({
  field,
  format: () => props.format,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
});

defineExpose({ element: api.element });

const { invalid, parts: { input } } = api;

defineSlots<{
  default?: (props: {
    props: typeof input.value;
    invalid: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="input">
    <slot :props="input" :invalid="invalid" />
  </TemplateMerge>
  <input v-else-if="as === 'input'" v-bind="input" :ref="input.ref">
  <component :is="as" v-else v-bind="input" :ref="input.ref">
    <slot :props="input" :invalid="invalid" />
  </component>
</template>
