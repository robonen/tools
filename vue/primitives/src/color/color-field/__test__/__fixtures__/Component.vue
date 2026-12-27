<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import type { ColorFormat } from '../../composables/context';
import AlphaSliderRoot from '../../../alpha-slider/components/AlphaSliderRoot.vue';
import AlphaSliderThumb from '../../../alpha-slider/components/AlphaSliderThumb.vue';
import ColorAreaRoot from '../../../color-area/components/ColorAreaRoot.vue';
import ColorAreaThumb from '../../../color-area/components/ColorAreaThumb.vue';
import HueSliderRoot from '../../../hue-slider/components/HueSliderRoot.vue';
import HueSliderThumb from '../../../hue-slider/components/HueSliderThumb.vue';
import ColorFieldInput from '../../components/ColorFieldInput.vue';
import ColorFieldLabel from '../../components/ColorFieldLabel.vue';
import ColorFieldRoot from '../../components/ColorFieldRoot.vue';
import ColorFieldSwatch from '../../components/ColorFieldSwatch.vue';

withDefaults(defineProps<{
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
</script>

<template>
  <form aria-label="Color field form" @submit.prevent>
    <ColorFieldRoot
      v-slot="{ formatted }"
      :default-value="defaultValue"
      :format="format"
      :disabled="disabled"
      :readonly="readonly"
      :required="required"
      :name="name"
      class="field-root"
    >
      <ColorFieldLabel>Brand color</ColorFieldLabel>

      <ColorAreaRoot :step="0.1" class="cluster-area" style="position: relative; width: 160px; height: 120px;">
        <ColorAreaThumb class="cluster-area-thumb" />
      </ColorAreaRoot>

      <HueSliderRoot :step="15" class="cluster-hue" style="position: relative; display: block; width: 160px; height: 16px;">
        <HueSliderThumb class="cluster-hue-thumb" />
      </HueSliderRoot>

      <AlphaSliderRoot :step="0.1" class="cluster-alpha" style="position: relative; display: block; width: 160px; height: 16px;">
        <AlphaSliderThumb class="cluster-alpha-thumb" />
      </AlphaSliderRoot>

      <ColorFieldSwatch :decorative="decorativeSwatch" class="cluster-swatch" />
      <ColorFieldInput class="cluster-input" />
      <output>{{ formatted }}</output>
    </ColorFieldRoot>
  </form>
</template>
