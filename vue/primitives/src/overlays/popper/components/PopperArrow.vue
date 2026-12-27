<script lang="ts">
import type { PrimitiveProps } from '../../../core/primitive';

/**
 * The arrow from `PopperContent` to the anchor, turned to the side the
 * content ended up on, hidden when it can't reach the anchor's center. An
 * `<svg>` triangle by default (`rounded` for a rounded tip); put your own
 * shape in the slot, or your own element with `as="template"`.
 */
export interface PopperArrowProps extends PrimitiveProps {
  /** @default 10 */
  width?: number;
  /** @default 5 */
  height?: number;
  /** The rounded tip for the built-in path. @default false */
  rounded?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectPopperContentContext } from '../composables/context';
import { usePopperArrow } from '../composables/usePopperArrow';

const props = withDefaults(defineProps<PopperArrowProps>(), { as: 'svg', rounded: undefined });

const { element, path, parts: { wrapper, arrow, svg } } = usePopperArrow({
  content: injectPopperContentContext(),
  width: () => props.width,
  height: () => props.height,
  rounded: () => props.rounded,
});

defineExpose({ $el: element, element });

defineSlots<{
  default?: (props: { props: typeof arrow.value }) => unknown;
}>();
</script>

<template>
  <span v-bind="wrapper" :ref="wrapper.ref">
    <TemplateMerge v-if="as === 'template'" :part="arrow">
      <slot :props="arrow" />
    </TemplateMerge>
    <svg v-else-if="as === 'svg'" v-bind="svg" :ref="svg.ref">
      <slot :props="svg">
        <path :d="path" />
      </slot>
    </svg>
    <component :is="as" v-else v-bind="svg" :ref="svg.ref">
      <slot :props="svg">
        <path :d="path" />
      </slot>
    </component>
  </span>
</template>
