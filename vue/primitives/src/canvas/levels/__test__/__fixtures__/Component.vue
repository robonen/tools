<script setup lang="ts">
import type { LevelsDirection, LevelsOrientation } from '../../composables/useLevels';
import type { LevelsValue } from '../../composables/utils';
import { shallowRef } from 'vue';
import LevelsRoot from '../../components/LevelsRoot.vue';
import LevelsThumb from '../../components/LevelsThumb.vue';
import LevelsTrack from '../../components/LevelsTrack.vue';

withDefaults(defineProps<{
  defaultValue?: LevelsValue;
  step?: number;
  gammaStep?: number;
  orientation?: LevelsOrientation;
  dir?: LevelsDirection;
  disabled?: boolean;
}>(), {
  defaultValue: () => ({ black: 20, gamma: 1, white: 230, outputBlack: 5, outputWhite: 250 }),
  step: 5,
  gammaStep: 0.1,
  orientation: 'horizontal',
  dir: undefined,
  disabled: false,
});

const committed = shallowRef<string>('');
</script>

<template>
  <div>
    <LevelsRoot
      v-slot="{ value }"
      :default-value="defaultValue"
      :step="step"
      :gamma-step="gammaStep"
      :orientation="orientation"
      :dir="dir"
      :disabled="disabled"
      aria-label="Tonal levels"
      @value-commit="committed = `${$event.black},${$event.gamma},${$event.white}`"
    >
      <LevelsTrack class="levels-rail" style="width: 255px; height: 24px; position: relative;">
        <LevelsThumb kind="black" />
        <LevelsThumb kind="gamma" />
        <LevelsThumb kind="white" />
        <LevelsThumb kind="outputBlack" />
        <LevelsThumb kind="outputWhite" />
      </LevelsTrack>
      <span data-summary>{{ value.black }}|{{ value.gamma.toFixed(2) }}|{{ value.white }}</span>
    </LevelsRoot>
    <span data-committed>{{ committed }}</span>
  </div>
</template>
