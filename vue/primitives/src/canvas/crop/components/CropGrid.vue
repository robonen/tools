<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Decorative (`aria-hidden="true"`) rule-of-thirds overlay inside `CropArea`.
 */
export interface CropGridProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Number of columns/rows the grid divides the box into. @default 3 */
  divisions?: number;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCropContext } from '../composables/context';
import { useCropGrid } from '../composables/useCrop';

const props = withDefaults(defineProps<CropGridProps>(), {
  as: 'div',
  divisions: undefined,
});

const crop = injectCropContext();
const api = useCropGrid({
  crop,
  divisions: () => props.divisions,
});

defineExpose({ element: api.element });

const { visible, lines, parts: { grid } } = api;

defineSlots<{
  default?: (props: { props: typeof grid.value; lines: number[] }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="visible && as === 'template'" :part="grid">
    <slot :props="grid" :lines="lines" />
  </TemplateMerge>
  <div v-else-if="visible && as === 'div'" v-bind="grid" :ref="grid.ref">
    <slot :props="grid" :lines="lines">
      <span
        v-for="(pct, i) in lines"
        :key="`v-${i}`"
        data-orientation="vertical"
        :style="{ position: 'absolute', top: '0', bottom: '0', left: `${pct}%`, width: '0' }"
      />
      <span
        v-for="(pct, i) in lines"
        :key="`h-${i}`"
        data-orientation="horizontal"
        :style="{ position: 'absolute', left: '0', right: '0', top: `${pct}%`, height: '0' }"
      />
    </slot>
  </div>
  <component :is="as" v-else-if="visible" v-bind="grid" :ref="grid.ref">
    <slot :props="grid" :lines="lines">
      <span
        v-for="(pct, i) in lines"
        :key="`v-${i}`"
        data-orientation="vertical"
        :style="{ position: 'absolute', top: '0', bottom: '0', left: `${pct}%`, width: '0' }"
      />
      <span
        v-for="(pct, i) in lines"
        :key="`h-${i}`"
        data-orientation="horizontal"
        :style="{ position: 'absolute', left: '0', right: '0', top: `${pct}%`, height: '0' }"
      />
    </slot>
  </component>
</template>
