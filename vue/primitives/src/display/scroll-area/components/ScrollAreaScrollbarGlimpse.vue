<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { ScrollbarKeyAction } from '../composables/useScrollAreaParts';
import type { ScrollAreaOrientation } from '../composables/utils';

/**
 * Scrollbar track pinned to the `'glimpse'` visibility strategy: briefly
 * reveals on pointer enter, auto-hides after `scrollHideDelay`, and transitions
 * into `'scroll'` behaviour during active scrolling or interaction.
 */
export interface ScrollAreaScrollbarGlimpseProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Scrollbar axis (`'vertical' | 'horizontal'`). @default 'vertical' */
  orientation?: ScrollAreaOrientation;
  /** Keep mounted regardless of visibility state. @default false */
  forceMount?: boolean;
  /** Custom keyboard mapping overriding APG `role="scrollbar"` defaults. */
  keymap?: KeymapOverrides<ScrollbarKeyAction>;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectScrollAreaContext, provideScrollAreaScrollbarContext } from '../composables/context';
import { useScrollAreaScrollbar } from '../composables/useScrollAreaParts';

const props = withDefaults(defineProps<ScrollAreaScrollbarGlimpseProps>(), {
  as: 'div',
  orientation: undefined,
  forceMount: undefined,
  keymap: undefined,
});

const scrollArea = injectScrollAreaContext();
const api = useScrollAreaScrollbar({
  scrollArea,
  type: 'glimpse',
  orientation: () => props.orientation,
  forceMount: () => props.forceMount,
  keymap: () => props.keymap,
});

provideScrollAreaScrollbarContext(api);

const {
  isPresent,
  parts: { scrollbar },
} = api;

defineExpose({
  $el: api.element,
  element: api.element,
});
</script>

<template>
  <div
    v-if="isPresent && as === 'div'"
    v-bind="scrollbar"
    :ref="scrollbar.ref"
  >
    <slot :props="scrollbar" />
  </div>
  <TemplateMerge
    v-else-if="isPresent && as === 'template'"
    :part="scrollbar"
  >
    <slot :props="scrollbar" />
  </TemplateMerge>
  <Primitive
    v-else-if="isPresent"
    :as="as"
    v-bind="scrollbar"
    :ref="scrollbar.ref"
  >
    <slot :props="scrollbar" />
  </Primitive>
</template>
