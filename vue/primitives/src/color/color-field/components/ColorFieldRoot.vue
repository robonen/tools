<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { HSVA, RGB } from '../../../internal/color';
import type { ColorFormat } from '../composables/context';

/**
 * Composite root of a color-picker cluster. Owns the canonical `HSVA` color,
 * coordinates descendant `ColorArea`, `HueSlider`, `AlphaSlider`,
 * `ColorFieldInput`, `ColorFieldLabel`, `ColorFieldSwatch`, and
 * `ColorFieldHiddenInput` parts, and participates in native `<form>` submission.
 */
export interface ColorFieldRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled value (`HSVA` object or CSS color string). */
  modelValue?: HSVA | string | null;
  /** Uncontrolled initial color (`HSVA` object or CSS color string). @default '#ff0000' */
  defaultValue?: HSVA | string;
  /** Serialization format emitted by `update:modelValue`. @default 'hex' */
  format?: ColorFormat;
  /** Disable interaction across all parts in the cluster. @default false */
  disabled?: boolean;
  /** Read-only mode across the cluster. @default false */
  readonly?: boolean;
  /** Mark the field as required for native `<form>` validation. @default false */
  required?: boolean;
  /** Hidden `<input>` field name for native `<form>` submission (`#rrggbbaa`). */
  name?: string;
  /** Target `<form>` id attribute. */
  form?: string;
  /** Explicit id forwarded to `ColorFieldInput`. */
  id?: string;
}

export interface ColorFieldRootEmits {
  'update:modelValue': [value: HSVA | string];
  valueCommit: [value: HSVA | string];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideColorFieldContext } from '../composables/context';
import { useColorField } from '../composables/useColorField';

const props = withDefaults(defineProps<ColorFieldRootProps>(), {
  as: 'div',
  modelValue: undefined,
  defaultValue: '#ff0000',
  format: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
});

const emit = defineEmits<ColorFieldRootEmits>();

const api = useColorField({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  format: () => props.format,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  onChange: value => emit('update:modelValue', value),
  onCommit: value => emit('valueCommit', value),
});

provideColorFieldContext(api);

defineExpose({
  element: api.element,
  hsva: api.hsva,
  rgb: api.rgb,
  hsv: api.hsv,
  cssColor: api.cssColor,
  hex: api.hex,
  hex8: api.hex8,
  rgbaString: api.rgbaString,
  hslaString: api.hslaString,
  formatted: api.formatted,
});

const {
  hsva,
  rgb,
  hex,
  cssColor,
  formatted,
  hasInput,
  parts: { root, input },
} = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    hsva: HSVA;
    rgb: RGB;
    hex: string;
    cssColor: string;
    formatted: string;
  }) => unknown;
}>();
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :hsva="hsva"
        :rgb="rgb"
        :hex="hex"
        :css-color="cssColor"
        :formatted="formatted"
      />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :hsva="hsva"
      :rgb="rgb"
      :hex="hex"
      :css-color="cssColor"
      :formatted="formatted"
    />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :hsva="hsva"
      :rgb="rgb"
      :hex="hex"
      :css-color="cssColor"
      :formatted="formatted"
    />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
