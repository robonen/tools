<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type {
  GradientEditorDirection,
  GradientEditorValueText,
  GradientStop,
  GradientType,
} from '../composables/utils';

/**
 * Headless root of a multi-stop linear/radial gradient editor.
 */
export interface GradientEditorRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled stops (`v-model`). */
  modelValue?: GradientStop[] | null;
  /** Uncontrolled initial stops. @default [] */
  defaultValue?: GradientStop[];
  /** Gradient type (`'linear'` or `'radial'`). @default 'linear' */
  type?: GradientType;
  /** Controlled linear angle (`v-model:angle`). */
  angle?: number | null;
  /** Uncontrolled initial linear angle in degrees. @default 90 */
  defaultAngle?: number;
  /** Controlled selected stop id (`v-model:selected-id`). */
  selectedId?: string | null;
  /** Uncontrolled initial selected stop id. */
  defaultSelectedId?: string | null;
  /** Minimum number of stops; removal is blocked at this floor. @default 2 */
  minStops?: number;
  /** Whether moving past a neighbour re-sorts (`true`) or clamps (`false`). @default true */
  reorder?: boolean;
  /** Keyboard step (fraction) for Arrow nudges. @default 0.001 */
  step?: number;
  /** Large keyboard step (`Shift+Arrow` / `PageUp` / `PageDown`). @default 0.05 */
  largeStep?: number;
  /** Optional grid snap increment (fraction). */
  snapStep?: number;
  /** Disable all interaction. @default false */
  disabled?: boolean;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: GradientEditorDirection;
  /** Optional per-stop `aria-valuetext` formatter. */
  valueText?: GradientEditorValueText;
}

export interface GradientEditorRootEmits {
  'update:modelValue': [stops: GradientStop[]];
  'update:angle': [angle: number];
  'update:selectedId': [id: string | null];
  addStop: [id: string];
  removeStop: [id: string];
  selectStop: [id: string | null];
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { provideGradientEditorContext } from '../composables/context';
import { useGradientEditor } from '../composables/useGradientEditor';

const props = withDefaults(defineProps<GradientEditorRootProps>(), {
  as: 'div',
  modelValue: undefined,
  defaultValue: undefined,
  type: undefined,
  angle: undefined,
  defaultAngle: undefined,
  selectedId: undefined,
  defaultSelectedId: undefined,
  minStops: undefined,
  reorder: undefined,
  step: undefined,
  largeStep: undefined,
  snapStep: undefined,
  disabled: undefined,
  dir: undefined,
  valueText: undefined,
});

const emit = defineEmits<GradientEditorRootEmits>();
const attrs = useAttrs();

const api = useGradientEditor({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  type: () => props.type,
  angle: () => props.angle,
  defaultAngle: () => props.defaultAngle,
  selectedId: () => props.selectedId,
  defaultSelectedId: () => props.defaultSelectedId,
  minStops: () => props.minStops,
  reorder: () => props.reorder,
  step: () => props.step,
  largeStep: () => props.largeStep,
  snapStep: () => props.snapStep,
  disabled: () => props.disabled,
  dir: () => props.dir,
  valueText: () => props.valueText,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  onChange: val => emit('update:modelValue', val),
  onAngleChange: val => emit('update:angle', val),
  onSelectedIdChange: (id) => {
    emit('update:selectedId', id);
    emit('selectStop', id);
  },
  onAddStop: id => emit('addStop', id),
  onRemoveStop: id => emit('removeStop', id),
});

provideGradientEditorContext(api);

defineExpose({
  element: api.element,
  stops: api.stops,
  cssGradient: api.cssGradient,
  selectedId: api.selectedId,
  addStop: api.addStop,
  removeStop: api.removeStop,
  updateStop: api.updateStop,
  moveStop: api.moveStop,
  select: api.select,
});

const {
  stops,
  selectedId: currentSelectedId,
  cssGradient,
  type: currentType,
  angle: currentAngle,
  canRemove,
  parts: { root },
} = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    stops: GradientStop[];
    selectedId: string | null;
    cssGradient: string;
    type: GradientType;
    angle: number;
    canRemove: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :stops="stops"
      :selected-id="currentSelectedId"
      :css-gradient="cssGradient"
      :type="currentType"
      :angle="currentAngle"
      :can-remove="canRemove"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :stops="stops"
      :selected-id="currentSelectedId"
      :css-gradient="cssGradient"
      :type="currentType"
      :angle="currentAngle"
      :can-remove="canRemove"
    />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :stops="stops"
      :selected-id="currentSelectedId"
      :css-gradient="cssGradient"
      :type="currentType"
      :angle="currentAngle"
      :can-remove="canRemove"
    />
  </component>
</template>
