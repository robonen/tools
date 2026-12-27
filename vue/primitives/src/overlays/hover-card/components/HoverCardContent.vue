<script lang="ts">
import type { PopperContentProps } from '../../popper/components/PopperContent.vue';

/**
 * The card, placed against the trigger and kept there. In the page while
 * open and during its exit animation or transition. Hovering it keeps it
 * open; Escape, a click outside, or scrolling the page under the trigger
 * closes it (each emits a cancelable event first). Its links and buttons are
 * out of the Tab order. Renders a positioned wrapper and the card inside it
 * (`data-side`, `data-align`, the `--hover-card-*` variables); attributes go
 * on the card.
 */
export interface HoverCardContentProps extends PopperContentProps {
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: boolean;
}

export interface HoverCardContentEmits {
  escapeKeyDown: [event: KeyboardEvent];
  pointerDownOutside: [event: PointerEvent | MouseEvent];
  /** Focus moved outside (it does not close the card). */
  focusOutside: [event: FocusEvent];
  /** A pointer down or focus outside, emitted before the two above. */
  interactOutside: [event: PointerEvent | MouseEvent | FocusEvent];
  /** It got its position. */
  placed: [];
}
</script>

<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import type { PartBindings } from '../../../core/parts';
import { TemplateMerge } from '../../../core/parts';
import { providePopperContentContext } from '../../popper/composables/context';
import { injectHoverCardContext } from '../composables/context';
import { useHoverCardContent } from '../composables/useHoverCardContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<HoverCardContentProps>(), {
  as: 'div',
  forceMount: undefined,
  sideFlip: undefined,
  alignFlip: undefined,
  avoidCollisions: undefined,
  hideShiftedArrow: undefined,
  hideWhenDetached: undefined,
  disableUpdateOnLayoutShift: undefined,
  prioritizePosition: undefined,
});
const emit = defineEmits<HoverCardContentEmits>();
const attrs: Record<string, unknown> = useAttrs();

const api = useHoverCardContent({
  hoverCard: injectHoverCardContext(),
  forceMount: () => props.forceMount,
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
  onEscapeKeyDown: event => emit('escapeKeyDown', event),
  onPointerDownOutside: event => emit('pointerDownOutside', event),
  onFocusOutside: event => emit('focusOutside', event),
  onInteractOutside: event => emit('interactOutside', event),
});

providePopperContentContext(api.popper);
// `$el` is the card, not the wrapper: a parent's template ref resolves to the element it styles and focuses.
defineExpose({ $el: api.element, element: api.element });

const { rendered, parts: { wrapper, content } } = api;

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();
</script>

<template>
  <div v-if="rendered" v-bind="wrapper" :ref="wrapper.ref">
    <TemplateMerge v-if="as === 'template'" :part="mergeProps(attrs, content)">
      <slot :props="mergeProps(attrs, content)" />
    </TemplateMerge>
    <component :is="as" v-else v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" />
    </component>
  </div>
</template>
