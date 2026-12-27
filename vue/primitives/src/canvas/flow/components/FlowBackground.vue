<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { FlowBackgroundVariant } from '../composables/types';

export type { FlowBackgroundVariant };

/**
 * A grid background drawn as an SVG `<pattern>` that pans and zooms with the
 * viewport. Sits behind the viewport layer (`z-index: 0`) and ignores pointer
 * events.
 */
export interface FlowBackgroundProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Pattern style. @default 'dots' */
  variant?: FlowBackgroundVariant;
  /** Grid spacing in flow units (single value or `[x, y]`). @default 20 */
  gap?: number | [number, number];
  /** Dot radius / line thickness in px. @default 1 */
  size?: number;
  /** Pattern colour. @default 'currentColor' */
  color?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useFlowBackground } from '../composables/useFlowParts';

const props = withDefaults(defineProps<FlowBackgroundProps>(), {
  as: 'svg',
  variant: 'dots',
  gap: 20,
  size: 1,
  color: 'currentColor',
});

const api = useFlowBackground({
  variant: () => props.variant,
  gap: () => props.gap,
  size: () => props.size,
  color: () => props.color,
});

defineExpose({ element: api.element });
const {
  variant: resolvedVariant,
  patternId,
  scaled,
  linePath,
  parts: { svg },
} = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="svg">
    <slot />
  </TemplateMerge>
  <svg v-else-if="as === 'svg'" v-bind="svg" :ref="svg.ref">
    <pattern
      :id="patternId"
      :x="scaled.x"
      :y="scaled.y"
      :width="scaled.w"
      :height="scaled.h"
      patternUnits="userSpaceOnUse"
    >
      <circle
        v-if="resolvedVariant === 'dots'"
        :cx="scaled.w / 2"
        :cy="scaled.h / 2"
        :r="scaled.s"
        fill="currentColor"
      />
      <path
        v-else
        :d="linePath"
        fill="none"
        stroke="currentColor"
        :stroke-width="scaled.s"
      />
    </pattern>
    <rect
      x="0"
      y="0"
      width="100%"
      height="100%"
      :fill="`url(#${patternId})`"
    />
  </svg>
  <component :is="as" v-else v-bind="svg" :ref="svg.ref">
    <slot />
  </component>
</template>
