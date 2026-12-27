<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type {
  AngleDialAction,
  AngleDialDirection,
  AngleDialWrap,
} from '../composables/useAngleDial';
import type { AngleDialSnap } from '../composables/utils';

/**
 * Circular angle / rotation picker in degrees (`0°` = up / 12 o'clock, increasing clockwise).
 */
export interface AngleDialRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled angle in degrees (`v-model:value`). */
  value?: number | null;
  /** Alias controlled angle in degrees (`v-model`). */
  modelValue?: number | null;
  /** Uncontrolled initial angle in degrees. @default 0 */
  defaultValue?: number;
  /** Min angle in degrees. @default 0 */
  min?: number;
  /** Max angle in degrees. @default 360 */
  max?: number;
  /** Step granularity in degrees. @default 1 */
  step?: number;
  /** Increment for Page keys / Shift+Arrow in degrees. @default 15 */
  largeStep?: number;
  /** Seam behavior at bounds (`'wrap'` or `'clamp'`). @default 'wrap' */
  wrap?: AngleDialWrap;
  /** Snap increments in degrees (scalar, list, or `undefined`). */
  snap?: AngleDialSnap;
  /** Disable all interaction. @default false */
  disabled?: boolean;
  /** Read-only mode. @default false */
  readonly?: boolean;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: AngleDialDirection;
  /** Hidden `<input>` name for native `<form>` submission. */
  name?: string;
  /** Target `<form>` id attribute. */
  form?: string;
  /** Custom keyboard mapping overriding default dial keys. */
  keymap?: KeymapOverrides<AngleDialAction>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
}

export interface AngleDialRootEmits {
  'update:value': [value: number];
  'update:modelValue': [value: number];
  valueCommit: [value: number];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideAngleDialContext } from '../composables/context';
import { useAngleDial } from '../composables/useAngleDial';

const props = withDefaults(defineProps<AngleDialRootProps>(), {
  as: 'div',
  value: undefined,
  modelValue: undefined,
  defaultValue: undefined,
  min: undefined,
  max: undefined,
  step: undefined,
  largeStep: undefined,
  wrap: undefined,
  snap: undefined,
  disabled: undefined,
  readonly: undefined,
  dir: undefined,
  name: undefined,
  form: undefined,
  keymap: undefined,
  agent: undefined,
});

const emit = defineEmits<AngleDialRootEmits>();

const api = useAngleDial({
  value: () => props.value,
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  min: () => props.min,
  max: () => props.max,
  step: () => props.step,
  largeStep: () => props.largeStep,
  wrap: () => props.wrap,
  snap: () => props.snap,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  dir: () => props.dir,
  name: () => props.name,
  form: () => props.form,
  keymap: () => props.keymap,
  agent: props.agent,
  onChange: (val) => {
    emit('update:value', val);
    emit('update:modelValue', val);
  },
  onCommit: val => emit('valueCommit', val),
});

provideAngleDialContext(api);

defineExpose({
  element: api.element,
  value: api.value,
});

const { value: currentAngle, hasInput, parts: { root, input } } = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    value: number;
  }) => unknown;
}>();
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :value="currentAngle" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :value="currentAngle" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :value="currentAngle" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>
