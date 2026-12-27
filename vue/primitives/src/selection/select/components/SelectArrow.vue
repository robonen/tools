<script lang="ts">
import type { PopperArrowProps } from '../../../overlays/popper/components/PopperArrow.vue';

/**
 * Arrow pointing from `SelectContent` to `SelectTrigger`, rendered only when
 * `SelectContent` uses `position="popper"`.
 */
export type SelectArrowProps = PopperArrowProps;
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { usePopperArrow } from '../../../overlays/popper/composables/usePopperArrow';
import { injectSelectContentContext } from '../composables/context';

const props = withDefaults(defineProps<SelectArrowProps>(), {
  as: 'svg',
  rounded: undefined,
});

const selectContent = injectSelectContentContext();
const { isPopper } = selectContent;

const { element, path, parts: { wrapper, arrow, svg } } = usePopperArrow({
  content: selectContent.popper,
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
  <span v-if="isPopper" v-bind="wrapper" :ref="wrapper.ref">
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
