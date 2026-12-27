<script setup lang="ts">
import type { LevelsDirection, LevelsOrientation } from '../../composables/useLevels';
import type { LevelsValue } from '../../composables/utils';
import { shallowRef } from 'vue';
import { useLevels, useLevelsThumb, useLevelsTrack } from '../../composables/useLevels';

const props = withDefaults(defineProps<{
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

const levels = useLevels({
  defaultValue: () => props.defaultValue,
  step: () => props.step,
  gammaStep: () => props.gammaStep,
  orientation: () => props.orientation,
  dir: () => props.dir,
  disabled: () => props.disabled,
  onCommit: (v) => {
    committed.value = `${v.black},${v.gamma},${v.white}`;
  },
});

const trackApi = useLevelsTrack({ levels });
const blackThumb = useLevelsThumb({ levels, kind: 'black' });
const gammaThumb = useLevelsThumb({ levels, kind: 'gamma' });
const whiteThumb = useLevelsThumb({ levels, kind: 'white' });
const outBlackThumb = useLevelsThumb({ levels, kind: 'outputBlack' });
const outWhiteThumb = useLevelsThumb({ levels, kind: 'outputWhite' });

const { value, parts: { root } } = levels;
const { parts: { track } } = trackApi;
const { parts: { thumb: blackPart } } = blackThumb;
const { parts: { thumb: gammaPart } } = gammaThumb;
const { parts: { thumb: whitePart } } = whiteThumb;
const { parts: { thumb: outBlackPart } } = outBlackThumb;
const { parts: { thumb: outWhitePart } } = outWhiteThumb;
</script>

<template>
  <div>
    <div v-bind="root" :ref="root.ref" aria-label="Tonal levels">
      <div v-bind="track" :ref="track.ref" class="levels-rail" style="width: 255px; height: 24px; position: relative;">
        <span v-bind="blackPart" :ref="blackPart.ref" />
        <span v-bind="gammaPart" :ref="gammaPart.ref" />
        <span v-bind="whitePart" :ref="whitePart.ref" />
        <span v-bind="outBlackPart" :ref="outBlackPart.ref" />
        <span v-bind="outWhitePart" :ref="outWhitePart.ref" />
      </div>
    </div>
    <span data-summary>{{ value.black }}|{{ value.gamma.toFixed(2) }}|{{ value.white }}</span>
    <span data-committed>{{ committed }}</span>
  </div>
</template>
