<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { LevelsHandleKind } from '../composables/utils';

/**
 * Draggable `role="slider"` handle for one levels `kind`.
 */
export interface LevelsThumbProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Which handle this thumb controls. */
  kind: LevelsHandleKind;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectLevelsContext } from '../composables/context';
import { useLevelsThumb } from '../composables/useLevels';

const props = withDefaults(defineProps<LevelsThumbProps>(), {
  as: 'span',
});

const attrs = useAttrs();
const levels = injectLevelsContext();
const api = useLevelsThumb({
  levels,
  kind: () => props.kind,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
});

defineExpose({ element: api.element });

const { value, level, percent, parts: { thumb } } = api;

defineSlots<{
  default?: (props: {
    props: typeof thumb.value;
    value: number;
    level: number;
    percent: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="thumb">
    <slot :props="thumb" :value="value" :level="level" :percent="percent" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :value="value" :level="level" :percent="percent" />
  </span>
  <component :is="as" v-else v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :value="value" :level="level" :percent="percent" />
  </component>
</template>
