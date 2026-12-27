<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { HSVA } from '../../../internal/color';
import type { ColorAreaAction, ColorAreaDirection } from '../composables/useColorArea';

/**
 * 2D saturation (`x: 0..1`) and brightness (`y: 1..0`) picker surface.
 * Exposes `--color-area-hue` for painting the full-saturation hue backdrop,
 * and works standalone (`v-model` / `defaultValue`) or inside `ColorFieldRoot`.
 */
export interface ColorAreaRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled standalone HSVA color (`v-model`). */
  modelValue?: HSVA | null;
  /** Uncontrolled initial HSVA color. @default { h: 0, s: 1, v: 1, a: 1 } */
  defaultValue?: HSVA;
  /** Keyboard step for saturation/brightness nudges (`0..1`). @default 0.01 */
  step?: number;
  /** Large keyboard step for Shift+Arrow and PageUp/PageDown (`0..1`). @default 0.1 */
  largeStep?: number;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: ColorAreaDirection;
  /** Disable interaction. @default false */
  disabled?: boolean;
  /** Read-only mode. @default false */
  readonly?: boolean;
  /** Hidden `<input>` field name for native `<form>` submission (`#rrggbbaa`). */
  name?: string;
  /** Target `<form>` id attribute. */
  form?: string;
  /** Custom `aria-valuetext` formatter describing both axes. */
  valueText?: (saturation: number, value: number) => string | undefined;
  /** Custom keyboard mapping overriding default 2D area keys. */
  keymap?: KeymapOverrides<ColorAreaAction>;
}

export interface ColorAreaRootEmits {
  'update:modelValue': [value: HSVA];
  valueCommit: [value: HSVA];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideColorAreaContext } from '../composables/context';
import { useColorArea } from '../composables/useColorArea';

const props = withDefaults(defineProps<ColorAreaRootProps>(), {
  as: 'div',
  modelValue: undefined,
  defaultValue: undefined,
  step: undefined,
  largeStep: undefined,
  dir: undefined,
  disabled: undefined,
  readonly: undefined,
  name: undefined,
  form: undefined,
  valueText: undefined,
  keymap: undefined,
});

const emit = defineEmits<ColorAreaRootEmits>();

const api = useColorArea({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  step: () => props.step,
  largeStep: () => props.largeStep,
  dir: () => props.dir,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  name: () => props.name,
  form: () => props.form,
  valueText: () => props.valueText,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
  onCommit: value => emit('valueCommit', value),
});

provideColorAreaContext(api);

defineExpose({
  element: api.element,
  saturation: api.saturation,
  value: api.value,
  hue: api.hue,
  hsva: api.hsva,
  hueColor: api.hueColor,
});

const { saturation, value, hue, hueColor, hasInput, parts: { root, input } } = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    saturation: number;
    value: number;
    hue: number;
    hueColor: string;
  }) => unknown;
}>();
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :saturation="saturation" :value="value" :hue="hue" :hue-color="hueColor" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :saturation="saturation" :value="value" :hue="hue" :hue-color="hueColor" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :saturation="saturation" :value="value" :hue="hue" :hue-color="hueColor" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
