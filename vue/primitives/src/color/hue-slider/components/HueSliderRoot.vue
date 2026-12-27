<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { HSVA } from '../../../internal/color';
import type { HueSliderAction, HueSliderDirection, HueSliderOrientation } from '../composables/useHueSlider';

/**
 * 1D slider rail for picking the hue (`0–360°`) of a color. Works standalone
 * (`v-model` / `defaultValue`) or inside a `ColorFieldRoot` cluster.
 */
export interface HueSliderRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled standalone HSVA color (`v-model`). */
  modelValue?: HSVA | null;
  /** Uncontrolled initial HSVA color. @default { h: 0, s: 1, v: 1, a: 1 } */
  defaultValue?: HSVA;
  /** Keyboard step in degrees. @default 1 */
  step?: number;
  /** Large-step multiplier (PageUp/PageDown and Shift+Arrow). @default 10 */
  largeStep?: number;
  /** Rail orientation. @default 'horizontal' */
  orientation?: HueSliderOrientation;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: HueSliderDirection;
  /** Reverse track growth direction. @default false */
  inverted?: boolean;
  /** Disable interaction. @default false */
  disabled?: boolean;
  /** Read-only mode. @default false */
  readonly?: boolean;
  /** Hidden `<input>` field name for native `<form>` submission. */
  name?: string;
  /** Target `<form>` id attribute. */
  form?: string;
  /** Custom `aria-valuetext` formatter. */
  valueText?: (hue: number) => string | undefined;
  /** Custom keyboard mapping overriding default slider keys. */
  keymap?: KeymapOverrides<HueSliderAction>;
}

export interface HueSliderRootEmits {
  'update:modelValue': [value: HSVA];
  valueCommit: [value: HSVA];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideHueSliderContext } from '../composables/context';
import { useHueSlider } from '../composables/useHueSlider';

const props = withDefaults(defineProps<HueSliderRootProps>(), {
  as: 'span',
  modelValue: undefined,
  defaultValue: undefined,
  step: undefined,
  largeStep: undefined,
  orientation: undefined,
  dir: undefined,
  inverted: undefined,
  disabled: undefined,
  readonly: undefined,
  name: undefined,
  form: undefined,
  valueText: undefined,
  keymap: undefined,
});

const emit = defineEmits<HueSliderRootEmits>();

const api = useHueSlider({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  step: () => props.step,
  largeStep: () => props.largeStep,
  orientation: () => props.orientation,
  dir: () => props.dir,
  inverted: () => props.inverted,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  name: () => props.name,
  form: () => props.form,
  valueText: () => props.valueText,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
  onCommit: value => emit('valueCommit', value),
});

provideHueSliderContext(api);

defineExpose({
  element: api.element,
  hue: api.hue,
  hsva: api.hsva,
  hueColor: api.hueColor,
});

const { hue, hueColor, hasInput, parts: { root, input } } = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    hue: number;
    hueColor: string;
  }) => unknown;
}>();
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :hue="hue" :hue-color="hueColor" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <span v-else-if="as === 'span'" v-bind="root" :ref="root.ref">
    <slot :props="root" :hue="hue" :hue-color="hueColor" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </span>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :hue="hue" :hue-color="hueColor" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
