<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import type { ColorFormat } from '../../composables/context';
import { useAlphaSlider, useAlphaSliderThumb } from '../../../alpha-slider/composables/useAlphaSlider';
import { useColorArea, useColorAreaThumb } from '../../../color-area/composables/useColorArea';
import { useHueSlider, useHueSliderThumb } from '../../../hue-slider/composables/useHueSlider';
import {
  useColorField,
  useColorFieldInput,
  useColorFieldLabel,
  useColorFieldSwatch,
} from '../../composables/useColorField';

const props = withDefaults(defineProps<{
  defaultValue?: HSVA | string;
  format?: ColorFormat;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  decorativeSwatch?: boolean;
  name?: string;
}>(), {
  defaultValue: '#ff0000',
  format: 'hex',
  disabled: false,
  readonly: false,
  required: false,
  decorativeSwatch: false,
  name: undefined,
});

const field = useColorField({
  defaultValue: props.defaultValue,
  format: () => props.format,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  name: () => props.name,
});

const { formatted, hasInput, parts: { root, input: hiddenInput } } = field;
const { parts: { label } } = useColorFieldLabel({ field });
const { parts: { swatch } } = useColorFieldSwatch({
  field,
  decorative: () => props.decorativeSwatch,
});
const { parts: { input: textInput } } = useColorFieldInput({ field });

const area = useColorArea({ field, step: 0.1 });
const { parts: { root: areaRoot } } = area;
const { parts: { thumb: areaThumb } } = useColorAreaThumb({ area });

const hue = useHueSlider({ field, step: 15 });
const { parts: { root: hueRoot } } = hue;
const { parts: { thumb: hueThumb } } = useHueSliderThumb({ slider: hue });

const alpha = useAlphaSlider({ field, step: 0.1 });
const { parts: { root: alphaRoot } } = alpha;
const { parts: { thumb: alphaThumb } } = useAlphaSliderThumb({ slider: alpha });
</script>

<template>
  <form aria-label="Color field form" @submit.prevent>
    <div v-bind="root" :ref="root.ref" class="field-root">
      <label v-bind="label" :ref="label.ref">Brand color</label>

      <div v-bind="areaRoot" :ref="areaRoot.ref" class="cluster-area" style="position: relative; width: 160px; height: 120px;">
        <span v-bind="areaThumb" :ref="areaThumb.ref" class="cluster-area-thumb" />
      </div>

      <span v-bind="hueRoot" :ref="hueRoot.ref" class="cluster-hue" style="position: relative; display: block; width: 160px; height: 16px;">
        <span v-bind="hueThumb" :ref="hueThumb.ref" class="cluster-hue-thumb" />
      </span>

      <span v-bind="alphaRoot" :ref="alphaRoot.ref" class="cluster-alpha" style="position: relative; display: block; width: 160px; height: 16px;">
        <span v-bind="alphaThumb" :ref="alphaThumb.ref" class="cluster-alpha-thumb" />
      </span>

      <span v-bind="swatch" :ref="swatch.ref" class="cluster-swatch" />
      <input v-bind="textInput" :ref="textInput.ref" class="cluster-input">
      <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
      <output>{{ formatted }}</output>
    </div>
  </form>
</template>
