<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { ScrollAreaType, ScrollDirection } from '../composables/utils';

/**
 * Headless scroll container replacing native OS scrollbars with accessible,
 * CSS-styleable custom scrollbars while keeping native scrolling, momentum,
 * and keyboard ergonomics intact.
 */
export interface ScrollAreaRootProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /**
   * Scrollbar visibility strategy (`'auto' | 'always' | 'scroll' | 'hover' | 'glimpse'`).
   * @default 'hover'
   */
  type?: ScrollAreaType;
  /** Reading direction (`'ltr' | 'rtl'`). Inherits from `ConfigProvider` when omitted. */
  dir?: ScrollDirection;
  /** Delay in ms before hiding scrollbars after interaction ends. @default 600 */
  scrollHideDelay?: number;
  /** Explicit id prefix for the viewport (`aria-controls` target of scrollbars). */
  id?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { provideScrollAreaContext } from '../composables/context';
import { useScrollArea } from '../composables/useScrollArea';

const props = withDefaults(defineProps<ScrollAreaRootProps>(), {
  as: 'div',
  type: undefined,
  dir: undefined,
  scrollHideDelay: undefined,
  id: undefined,
});

const api = useScrollArea({
  type: () => props.type,
  dir: () => props.dir,
  scrollHideDelay: () => props.scrollHideDelay,
  id: () => props.id,
});

provideScrollAreaContext(api);

const {
  parts: { root },
} = api;

defineExpose({
  $el: api.element,
  element: api.element,
  viewport: api.viewport,
  scrollTop: api.scrollTop,
  scrollTopLeft: api.scrollTopLeft,
  scrollTo: api.scrollTo,
});
</script>

<template>
  <div
    v-if="as === 'div'"
    v-bind="root"
    :ref="root.ref"
  >
    <slot :props="root" />
  </div>
  <TemplateMerge
    v-else-if="as === 'template'"
    :part="root"
  >
    <slot :props="root" />
  </TemplateMerge>
  <Primitive
    v-else
    :as="as"
    v-bind="root"
    :ref="root.ref"
  >
    <slot :props="root" />
  </Primitive>
</template>
