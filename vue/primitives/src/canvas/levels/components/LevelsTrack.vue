<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * The `0..255` rail the levels thumbs travel along, rendered inside `LevelsRoot`.
 */
export interface LevelsTrackProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectLevelsContext } from '../composables/context';
import { useLevelsTrack } from '../composables/useLevels';

withDefaults(defineProps<LevelsTrackProps>(), {
  as: 'div',
});

const levels = injectLevelsContext();
const api = useLevelsTrack({ levels });

defineExpose({ element: api.element });

const { parts: { track } } = api;

defineSlots<{
  default?: (props: { props: typeof track.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="track">
    <slot :props="track" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="track" :ref="track.ref">
    <slot :props="track" />
  </div>
  <component :is="as" v-else v-bind="track" :ref="track.ref">
    <slot :props="track" />
  </component>
</template>
