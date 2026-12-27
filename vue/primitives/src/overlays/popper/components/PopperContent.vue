<script lang="ts">
import type { ReferenceElement } from '@floating-ui/vue';
import type { PrimitiveProps } from '../../../core/primitive';
import type { Align, Side } from '../composables/placement';

/**
 * The floating element, placed on a side of the anchor and kept there on
 * scroll, resize and layout shifts, moved or flipped to stay inside the
 * boundary. Renders a positioned wrapper (with `--popper-*` variables) and the
 * content inside it (`data-side`, `data-align`); attributes go on the content.
 * The building block of tooltips, popovers, menus and selects.
 */
export interface PopperContentProps extends PrimitiveProps {
  /** The preferred side of the anchor. @default 'bottom' */
  side?: Side;
  /** The distance (px) from the anchor. @default 0 */
  sideOffset?: number;
  /** Flip to the opposite side on a collision. @default true */
  sideFlip?: boolean;
  /** The preferred alignment against the anchor. @default 'center' */
  align?: Align;
  /** The offset (px) from the alignment edge. @default 0 */
  alignOffset?: number;
  /** Flip the alignment on a collision. @default true */
  alignFlip?: boolean;
  /** Move to stay inside the boundary. @default true */
  avoidCollisions?: boolean;
  /** The collision boundary. @default the viewport */
  collisionBoundary?: Array<Element | null> | Element | null;
  /** The distance (px) from the boundary that counts as a collision. @default 0 */
  collisionPadding?: number | Partial<Record<Side, number>>;
  /** The padding (px) between the arrow and the content edges. @default 0 */
  arrowPadding?: number;
  /** Hide the arrow when it can't point at the anchor's center. @default true */
  hideShiftedArrow?: boolean;
  /** `'always'` keeps it next to the anchor even when that overflows. @default 'partial' */
  sticky?: 'always' | 'partial';
  /** Hide it while the anchor is scrolled out of view. @default false */
  hideWhenDetached?: boolean;
  /** @default 'fixed' */
  positionStrategy?: 'absolute' | 'fixed';
  /** `'always'` updates the position every frame. @default 'optimized' */
  updatePositionStrategy?: 'always' | 'optimized';
  /** Don't update the position on layout shifts. @default false */
  disableUpdateOnLayoutShift?: boolean;
  /** Keep it inside the viewport over keeping the side. @default false */
  prioritizePosition?: boolean;
  /** Place it against this instead of the anchor. */
  reference?: ReferenceElement;
}

export interface PopperContentEmits {
  /** It got its position. */
  placed: [];
}
</script>

<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import type { PartBindings } from '../../../core/parts';
import { TemplateMerge } from '../../../core/parts';
import { injectPopperContext, providePopperContentContext } from '../composables/context';
import { usePopperContent } from '../composables/usePopperContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PopperContentProps>(), {
  as: 'div',
  sideFlip: undefined,
  alignFlip: undefined,
  avoidCollisions: undefined,
  hideShiftedArrow: undefined,
  hideWhenDetached: undefined,
  disableUpdateOnLayoutShift: undefined,
  prioritizePosition: undefined,
});
const emit = defineEmits<PopperContentEmits>();
const attrs: Record<string, unknown> = useAttrs();

const api = usePopperContent({
  popper: injectPopperContext(),
  side: () => props.side,
  sideOffset: () => props.sideOffset,
  sideFlip: () => props.sideFlip,
  align: () => props.align,
  alignOffset: () => props.alignOffset,
  alignFlip: () => props.alignFlip,
  avoidCollisions: () => props.avoidCollisions,
  collisionBoundary: () => props.collisionBoundary,
  collisionPadding: () => props.collisionPadding,
  arrowPadding: () => props.arrowPadding,
  hideShiftedArrow: () => props.hideShiftedArrow,
  sticky: () => props.sticky,
  hideWhenDetached: () => props.hideWhenDetached,
  positionStrategy: () => props.positionStrategy,
  updatePositionStrategy: () => props.updatePositionStrategy,
  disableUpdateOnLayoutShift: () => props.disableUpdateOnLayoutShift,
  prioritizePosition: () => props.prioritizePosition,
  reference: () => props.reference,
  onPlaced: () => emit('placed'),
});

providePopperContentContext(api);
// `$el` is the content, not the wrapper: a parent's template ref resolves to the element it styles and focuses.
defineExpose({ $el: api.element, element: api.element });

const { wrapper, content } = api.parts;

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();
</script>

<template>
  <div v-bind="wrapper" :ref="wrapper.ref">
    <TemplateMerge v-if="as === 'template'" :part="mergeProps(attrs, content)">
      <slot :props="mergeProps(attrs, content)" />
    </TemplateMerge>
    <component :is="as" v-else v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" />
    </component>
  </div>
</template>
