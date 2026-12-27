<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type {
  CompareSliderAction,
  CompareSliderDirection,
  CompareSliderOrientation,
  CompareSliderValueText,
} from '../composables/useCompareSlider';

/**
 * Before/after split-reveal slider root owning `position` (`0–100%`).
 */
export interface CompareSliderRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled reveal position (`0–100`, `v-model:position`). */
  position?: number;
  /** Alias controlled reveal position (`0–100`, `v-model`). */
  modelValue?: number;
  /** Uncontrolled initial reveal position (`0–100`). @default 50 */
  defaultPosition?: number;
  /** Alias uncontrolled initial reveal position (`0–100`). */
  defaultValue?: number;
  /** Orientation. @default 'horizontal' */
  orientation?: CompareSliderOrientation;
  /** Disable all interaction. @default false */
  disabled?: boolean;
  /** Invert the direction of interaction and revealed side. @default false */
  inverted?: boolean;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: CompareSliderDirection;
  /** Position change per Arrow key press. @default 1 */
  keyboardStep?: number;
  /** Position change per Shift+Arrow / Page key press. @default 10 */
  keyboardLargeStep?: number;
  /** Follow pointer on hover without pressing. @default false */
  hover?: boolean;
  /** Optional formatter for the handle's `aria-valuetext`. */
  valueText?: CompareSliderValueText;
  /** Hidden `<input>` name for native `<form>` submission. */
  name?: string;
  /** Target `<form>` id attribute. */
  form?: string;
  /** Custom keyboard mapping overriding default slider keys. */
  keymap?: KeymapOverrides<CompareSliderAction>;
}

export interface CompareSliderRootEmits {
  'update:position': [value: number];
  'update:modelValue': [value: number];
  positionCommit: [value: number];
  valueCommit: [value: number];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideCompareSliderContext } from '../composables/context';
import { useCompareSlider } from '../composables/useCompareSlider';

const props = withDefaults(defineProps<CompareSliderRootProps>(), {
  as: 'div',
  position: undefined,
  modelValue: undefined,
  defaultPosition: undefined,
  defaultValue: undefined,
  orientation: undefined,
  disabled: undefined,
  inverted: undefined,
  dir: undefined,
  keyboardStep: undefined,
  keyboardLargeStep: undefined,
  hover: undefined,
  valueText: undefined,
  name: undefined,
  form: undefined,
  keymap: undefined,
});

const emit = defineEmits<CompareSliderRootEmits>();

const api = useCompareSlider({
  position: () => props.position,
  modelValue: () => props.modelValue,
  defaultPosition: () => props.defaultPosition,
  defaultValue: () => props.defaultValue,
  orientation: () => props.orientation,
  disabled: () => props.disabled,
  inverted: () => props.inverted,
  dir: () => props.dir,
  keyboardStep: () => props.keyboardStep,
  keyboardLargeStep: () => props.keyboardLargeStep,
  hover: () => props.hover,
  valueText: () => props.valueText,
  name: () => props.name,
  form: () => props.form,
  keymap: () => props.keymap,
  onChange: (val) => {
    emit('update:position', val);
    emit('update:modelValue', val);
  },
  onCommit: (val) => {
    emit('positionCommit', val);
    emit('valueCommit', val);
  },
});

provideCompareSliderContext(api);

defineExpose({
  element: api.element,
  position: api.position,
});

const { position: currentPosition, hasInput, parts: { root, input } } = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    position: number;
  }) => unknown;
}>();
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :position="currentPosition" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :position="currentPosition" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :position="currentPosition" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
