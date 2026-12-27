<script lang="ts">
import type { PopperArrowProps } from '../../../overlays/popper/components/PopperArrow.vue';

/**
 * Optional floating SVG arrow inside `ComboboxContent`, rendered only when
 * `ComboboxContent` is in `'popper'` positioning mode.
 */
export type ComboboxArrowProps = PopperArrowProps;
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { usePopperArrow } from '../../../overlays/popper/composables/usePopperArrow';
import { injectComboboxContentContext } from '../composables/context';

const props = withDefaults(defineProps<ComboboxArrowProps>(), {
  rounded: false,
});

const content = injectComboboxContentContext();
const api = usePopperArrow({
  content: content.popper,
  width: () => props.width,
  height: () => props.height,
  rounded: () => props.rounded,
});

defineExpose({ element: api.element });

const { isPopper } = content;
const { wrapper, arrow, svg } = api.parts;
const { path } = api;
</script>

<template>
  <span v-if="isPopper" v-bind="wrapper" :ref="wrapper.ref">
    <TemplateMerge v-if="as === 'template'" :part="arrow">
      <slot :props="arrow" />
    </TemplateMerge>
    <svg v-else-if="!as || as === 'svg'" v-bind="svg" :ref="svg.ref">
      <slot :props="svg">
        <path :d="path" />
      </slot>
    </svg>
    <Primitive v-else :as="as" v-bind="svg" :ref="svg.ref">
      <slot :props="svg">
        <path :d="path" />
      </slot>
    </Primitive>
  </span>
</template>
