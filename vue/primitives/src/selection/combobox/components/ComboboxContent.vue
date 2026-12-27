<script lang="ts">
import type { PopperContentProps } from '../../../overlays/popper/components/PopperContent.vue';
import type { ComboboxPosition } from '../composables/useComboboxContent';

/**
 * Popup `role="listbox"` container of a combobox: coordinates `'popper'` or
 * `'inline'` positioning, focus guards, outside dismissal, polite result-count
 * live announcements, and `hideWhenEmpty` / `data-empty`.
 */
export interface ComboboxContentProps extends PopperContentProps {
  /** Positioning mode: floating `'popper'` or static `'inline'`. @default 'popper' */
  position?: ComboboxPosition;
  /** Keep mounted while closed for external animations. @default false */
  forceMount?: boolean;
  /** Hide (`display: none`) when zero options match the filter. @default false */
  hideWhenEmpty?: boolean;
  /** Block outside pointer events and isolate background from AT. @default false */
  disableOutsidePointerEvents?: boolean;
  /** Lock body scroll while open. @default false */
  bodyLock?: boolean;
  /** Alias for `bodyLock`. @default false */
  disableOutsideScroll?: boolean;
}

export type ComboboxContentImplProps = ComboboxContentProps;

export interface ComboboxContentEmits {
  closeAutoFocus: [event: Event];
  escapeKeyDown: [event: KeyboardEvent];
  pointerDownOutside: [event: PointerEvent | MouseEvent];
  focusOutside: [event: FocusEvent];
  interactOutside: [event: PointerEvent | MouseEvent | FocusEvent];
}

export type ComboboxContentImplEmits = ComboboxContentEmits;
</script>

<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { providePopperContentContext } from '../../../overlays/popper/composables/context';
import { injectComboboxContext, provideComboboxContentContext } from '../composables/context';
import { useComboboxContent } from '../composables/useComboboxContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ComboboxContentProps>(), {
  position: undefined,
  forceMount: undefined,
  hideWhenEmpty: undefined,
  disableOutsidePointerEvents: undefined,
  bodyLock: undefined,
  disableOutsideScroll: undefined,
  sideFlip: undefined,
  alignFlip: undefined,
  avoidCollisions: undefined,
  hideShiftedArrow: undefined,
  hideWhenDetached: undefined,
  disableUpdateOnLayoutShift: undefined,
  prioritizePosition: undefined,
});

const emit = defineEmits<ComboboxContentEmits>();
const attrs = useAttrs();

const combobox = injectComboboxContext();
const api = useComboboxContent({
  combobox,
  position: () => props.position,
  forceMount: () => props.forceMount,
  hideWhenEmpty: () => props.hideWhenEmpty,
  disableOutsidePointerEvents: () => props.disableOutsidePointerEvents,
  bodyLock: () => props.bodyLock,
  disableOutsideScroll: () => props.disableOutsideScroll,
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
  onCloseAutoFocus: event => emit('closeAutoFocus', event),
  onEscapeKeyDown: event => emit('escapeKeyDown', event),
  onPointerDownOutside: event => emit('pointerDownOutside', event),
  onFocusOutside: event => emit('focusOutside', event),
  onInteractOutside: event => emit('interactOutside', event),
});

provideComboboxContentContext(api);
providePopperContentContext(api.popper);

defineExpose({ element: api.element });

const { announceText } = combobox;
const { rendered: isRendered, isEmpty } = api;
const { wrapper, content, liveRegion } = api.parts;
const mergedContent = computed(() => mergeProps(attrs, content.value));
</script>

<template>
  <div v-if="isRendered" v-bind="wrapper" :ref="wrapper.ref">
    <span v-bind="liveRegion">{{ announceText }}</span>
    <TemplateMerge v-if="as === 'template'" :part="mergedContent">
      <slot :props="mergedContent" :empty="isEmpty" />
    </TemplateMerge>
    <div v-else-if="!as || as === 'div'" v-bind="mergedContent" :ref="content.ref">
      <slot :empty="isEmpty" />
    </div>
    <Primitive v-else :as="as" v-bind="mergedContent" :ref="content.ref">
      <slot :empty="isEmpty" />
    </Primitive>
  </div>
</template>
