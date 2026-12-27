<script setup lang="ts">
import { ref } from 'vue';
import SliderRange from '../../components/SliderRange.vue';
import SliderRoot from '../../components/SliderRoot.vue';
import SliderThumb from '../../components/SliderThumb.vue';
import SliderTrack from '../../components/SliderTrack.vue';

const { defaultValue = [40], disabled = false, name, orientation, inverted = false, minSteps = 0, step = 1 } = defineProps<{ defaultValue?: number[]; disabled?: boolean; name?: string; orientation?: 'horizontal' | 'vertical'; inverted?: boolean; minSteps?: number; step?: number }>();
const model = ref(defaultValue);
// The fixture's own name, else the thumb's default one (an undefined attribute would remove it).
const nameOf = (props: Record<string, unknown>) => (defaultValue.length === 1 ? 'Volume' : props['aria-label'] as string | undefined);
const commits = ref(0);
</script>

<template>
  <form aria-label="Filters">
    <SliderRoot v-slot="{ props: root }" v-model="model" :default-value="defaultValue" :disabled="disabled" :name="name" :orientation="orientation" :inverted="inverted" :min-steps-between-thumbs="minSteps" :step="step" as="template" @value-commit="commits++">
      <div v-bind="root" :ref="root.ref" class="mine">
        <SliderTrack v-slot="{ props: track }" as="template">
          <div v-bind="track" :ref="track.ref" class="track" :style="orientation === 'vertical' ? 'position: relative; display: block; width: 8px; height: 200px' : 'position: relative; display: block; width: 200px; height: 8px'">
            <SliderRange class="range" style="position: absolute; display: block" />
            <SliderThumb v-for="(_, i) in defaultValue" v-slot="{ props }" :key="i" as="template">
              <span v-bind="props" :ref="props.ref" class="thumb" style="position: absolute; display: block; width: 10px; height: 10px" :aria-label="nameOf(props)" />
            </SliderThumb>
          </div>
        </SliderTrack>
      </div>
    </SliderRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ model.join(',') }}|{{ commits }}</output>
</template>
