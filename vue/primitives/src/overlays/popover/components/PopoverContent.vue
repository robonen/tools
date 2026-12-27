<script lang="ts">
import type { PopperContentProps } from '../../popper/components/PopperContent.vue';

/**
 * The panel, placed against the trigger (or the anchor) and kept there. In
 * the page while open and during its exit animation or transition. Focus
 * moves into it on open and back to the trigger on close; Escape and outside
 * interactions close it, a pointer down on the trigger only toggles it. Each
 * of those emits a cancelable event first: call `event.preventDefault()` to
 * keep it open, or to keep focus where it is. Renders a positioned wrapper
 * and the panel inside it (`role="dialog"`, `data-side`, `data-align`, the
 * `--popover-*` variables); attributes go on the panel.
 */
export interface PopoverContentProps extends PopperContentProps {
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: boolean;
}

export interface PopoverContentEmits {
  /** Before focus moves in on open. */
  openAutoFocus: [event: Event];
  /** Before focus returns to the trigger on close. */
  closeAutoFocus: [event: Event];
  escapeKeyDown: [event: KeyboardEvent];
  pointerDownOutside: [event: PointerEvent | MouseEvent];
  /** Focus moved outside (closes a non-modal popover). */
  focusOutside: [event: FocusEvent];
  /** A pointer down or focus outside, emitted before the two above. */
  interactOutside: [event: PointerEvent | MouseEvent | FocusEvent];
  /** Escape or an outside interaction nobody prevented is closing the popover. */
  dismiss: [];
  /** It got its position. */
  placed: [];
}
</script>

<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import type { PartBindings } from '../../../core/parts';
import { TemplateMerge } from '../../../core/parts';
import { providePopperContentContext } from '../../popper/composables/context';
import { injectPopoverContext } from '../composables/context';
import { usePopoverContent } from '../composables/usePopoverContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PopoverContentProps>(), {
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
const emit = defineEmits<PopoverContentEmits>();
const attrs: Record<string, unknown> = useAttrs();

const api = usePopoverContent({
  popover: injectPopoverContext(),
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
  onOpenAutoFocus: event => emit('openAutoFocus', event),
  onCloseAutoFocus: event => emit('closeAutoFocus', event),
  onEscapeKeyDown: event => emit('escapeKeyDown', event),
  onPointerDownOutside: event => emit('pointerDownOutside', event),
  onFocusOutside: event => emit('focusOutside', event),
  onInteractOutside: event => emit('interactOutside', event),
  onDismiss: () => emit('dismiss'),
});

providePopperContentContext(api.popper);
// `$el` is the panel, not the wrapper: a parent's template ref resolves to the element it styles and focuses.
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
