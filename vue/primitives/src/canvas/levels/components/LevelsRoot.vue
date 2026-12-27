<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type {
  LevelsAction,
  LevelsDirection,
  LevelsOrientation,
} from '../composables/useLevels';
import type { LevelsValue } from '../composables/utils';

/**
 * Constrained multi-thumb levels adjustment control (`black`, `gamma`, `white`,
 * `outputBlack`, `outputWhite`).
 */
export interface LevelsRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled levels adjustment (`v-model`). */
  modelValue?: LevelsValue | null;
  /** Uncontrolled initial levels adjustment. */
  defaultValue?: LevelsValue;
  /** Step for the `0..255` handles. @default 1 */
  step?: number;
  /** Step for the gamma handle. @default 0.01 */
  gammaStep?: number;
  /** Large-step multiplier (Page keys / Shift+Arrow). @default 10 */
  largeStep?: number;
  /** Minimum gap (in `step`s) kept between `black` and `white`. @default 1 */
  minStepsBetweenHandles?: number;
  /** Disable all interaction. @default false */
  disabled?: boolean;
  /** Orientation. @default 'horizontal' */
  orientation?: LevelsOrientation;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: LevelsDirection;
  /** Invert the direction of interaction. @default false */
  inverted?: boolean;
  /** Custom keyboard mapping overriding default slider keys. */
  keymap?: KeymapOverrides<LevelsAction>;
}

export interface LevelsRootEmits {
  'update:modelValue': [value: LevelsValue];
  valueCommit: [value: LevelsValue];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideLevelsContext } from '../composables/context';
import { useLevels } from '../composables/useLevels';

const props = withDefaults(defineProps<LevelsRootProps>(), {
  as: 'div',
  modelValue: undefined,
  defaultValue: undefined,
  step: undefined,
  gammaStep: undefined,
  largeStep: undefined,
  minStepsBetweenHandles: undefined,
  disabled: undefined,
  orientation: undefined,
  dir: undefined,
  inverted: undefined,
  keymap: undefined,
});

const emit = defineEmits<LevelsRootEmits>();

const api = useLevels({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  step: () => props.step,
  gammaStep: () => props.gammaStep,
  largeStep: () => props.largeStep,
  minStepsBetweenHandles: () => props.minStepsBetweenHandles,
  disabled: () => props.disabled,
  orientation: () => props.orientation,
  dir: () => props.dir,
  inverted: () => props.inverted,
  keymap: () => props.keymap,
  onChange: val => emit('update:modelValue', val),
  onCommit: val => emit('valueCommit', val),
});

provideLevelsContext(api);

defineExpose({
  element: api.element,
  value: api.value,
  getOutputCurve: api.getOutputCurve,
  autoLevels: api.autoLevels,
});

const { value, getOutputCurve, autoLevels, parts: { root } } = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    value: LevelsValue;
    getOutputCurve: (size?: number) => number[];
    autoLevels: (histogram?: number[]) => boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :value="value"
      :get-output-curve="getOutputCurve"
      :auto-levels="autoLevels"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :value="value"
      :get-output-curve="getOutputCurve"
      :auto-levels="autoLevels"
    />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :value="value"
      :get-output-curve="getOutputCurve"
      :auto-levels="autoLevels"
    />
  </component>
</template>
