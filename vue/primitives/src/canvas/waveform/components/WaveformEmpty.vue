<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Placeholder shown when `WaveformRoot` has no peaks / zero duration or is `loading`.
 */
export interface WaveformEmptyProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Also render while the root is `loading`. @default true */
  whileLoading?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectWaveformContext } from '../composables/context';
import { useWaveformEmpty } from '../composables/useWaveform';

const props = withDefaults(defineProps<WaveformEmptyProps>(), {
  as: 'div',
  whileLoading: undefined,
});

const waveform = injectWaveformContext();
const api = useWaveformEmpty({
  waveform,
  whileLoading: () => props.whileLoading,
});

defineExpose({ element: api.element });

const { visible, isEmpty, loading, parts: { empty } } = api;

defineSlots<{
  default?: (props: { props: typeof empty.value; isEmpty: boolean; loading: boolean }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="visible && as === 'template'" :part="empty">
    <slot :props="empty" :is-empty="isEmpty" :loading="loading" />
  </TemplateMerge>
  <div v-else-if="visible && as === 'div'" v-bind="empty" :ref="empty.ref">
    <slot :props="empty" :is-empty="isEmpty" :loading="loading" />
  </div>
  <component :is="as" v-else-if="visible" v-bind="empty" :ref="empty.ref">
    <slot :props="empty" :is-empty="isEmpty" :loading="loading" />
  </component>
</template>
