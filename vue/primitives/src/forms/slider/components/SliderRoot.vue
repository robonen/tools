<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { SliderAction, SliderDirection, SliderOrientation, SliderThumbAlignment, SliderValueText } from '../composables/useSlider';

/**
 * A slider for one value or a range of several within known bounds, like a
 * volume or a price range. Holds the values (`v-model` or `defaultValue`, an
 * array with one number per thumb), snaps them to `step`, keeps them within
 * `min`/`max` and in order (`minStepsBetweenThumbs` apart). A press on the
 * track moves the closest thumb there and drags it; `valueCommit` fires when a
 * drag is released or a key changed the values. Contains a `SliderTrack` with
 * a `SliderRange`, and one `SliderThumb` per value. With a `name`, each thumb
 * submits its value (`name[]` with several).
 */
export interface SliderRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled values (`v-model`), one per thumb. */
  modelValue?: number[] | null;
  /** Initial values while uncontrolled, and the ones a form reset restores. @default [min] */
  defaultValue?: number | number[];
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** @default 1 */
  step?: number;
  /** Steps of `step` that keep neighbouring thumbs apart. @default 0 */
  minStepsBetweenThumbs?: number;
  /** How many steps PageUp/PageDown and Shift+Arrow take. @default 10 */
  largeStep?: number;
  /** @default 'horizontal' */
  orientation?: SliderOrientation;
  /** Reading direction. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: SliderDirection;
  /** Grows the other way: from the right (or the left in `rtl`), from the top when vertical. */
  inverted?: boolean;
  disabled?: boolean;
  /** Form field name of the values. */
  name?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** `'contain'` keeps the thumbs inside the track at the ends. @default 'overflow' */
  thumbAlignment?: SliderThumbAlignment;
  /** A readable text for each thumb's value (`aria-valuetext`). */
  valueText?: SliderValueText;
  /** Extra key bindings for the thumbs; `null` removes one. */
  keymap?: Keymap<SliderAction>;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'span'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideSliderContext } from '../composables/context';
import { useSlider } from '../composables/useSlider';

const props = withDefaults(defineProps<SliderRootProps>(), {
  modelValue: undefined,
  inverted: undefined,
  disabled: undefined,
  as: 'span',
});

const emit = defineEmits<{
  'update:modelValue': [values: number[]];
  /** A drag was released, or a key changed the values. */
  valueCommit: [values: number[]];
}>();

const api = useSlider({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  min: () => props.min,
  max: () => props.max,
  step: () => props.step,
  minStepsBetweenThumbs: () => props.minStepsBetweenThumbs,
  largeStep: () => props.largeStep,
  orientation: () => props.orientation,
  dir: () => props.dir,
  inverted: () => props.inverted,
  disabled: () => props.disabled,
  name: () => props.name,
  form: () => props.form,
  thumbAlignment: () => props.thumbAlignment,
  valueText: () => props.valueText,
  keymap: () => props.keymap,
  onChange: values => emit('update:modelValue', values),
  onCommit: values => emit('valueCommit', values),
});

provideSliderContext(api);
defineExpose({ element: api.element, values: api.values });

const { root } = api.parts;
const { values } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :values="values" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="root" :ref="root.ref">
    <slot :props="root" :values="values" />
  </span>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :values="values" />
  </component>
</template>
