<script lang="ts">
import type { Keymap } from '@robonen/vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { PopperContentProps } from '../../../overlays/popper/components/PopperContent.vue';

/**
 * The floating list of a menu (`role="menu"`), placed against its anchor and
 * kept in view. Rendered while open and during its exit animation (`forceMount`
 * keeps it rendered while closed). On open it takes focus (passing it to the
 * first item when opened from the keyboard); arrow keys, Home/End, PageUp/PageDown
 * and typeahead move across items, Tab stays inside, and Escape or an outside
 * interaction closes it. Renders a positioned wrapper and the menu element
 * inside it (`--primitives-menu-content-*` variables); attributes go on the menu.
 */
export interface MenuContentProps extends PopperContentProps {
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: boolean;
  /** Arrow keys wrap from the last item to the first and back. @default false */
  loop?: boolean;
  /** Lock page scroll while open. @default true when `modal` is true */
  disableOutsideScroll?: boolean;
  /** Key bindings for item navigation (`null` disables a key). */
  keymap?: Keymap<RovingAction>;
}

export interface MenuContentEmits {
  /** Before focus moves in on open. */
  openAutoFocus: [event: Event];
  /** Before focus returns on close. */
  closeAutoFocus: [event: Event];
  /** The content itself got focus from the keyboard (before the first item gets it). */
  entryFocus: [event: Event];
  escapeKeyDown: [event: KeyboardEvent];
  pointerDownOutside: [event: PointerEvent | MouseEvent];
  focusOutside: [event: FocusEvent];
  interactOutside: [event: PointerEvent | MouseEvent | FocusEvent];
  /** Escape or an outside interaction nobody prevented is closing the menu. */
  dismiss: [];
  /** It got its position. */
  placed: [];
}
</script>

<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { providePopperContentContext } from '../../../overlays/popper/composables/context';
import { injectMenuContext, provideMenuContentContext } from '../composables/context';
import { useMenuContent } from '../composables/useMenuContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<MenuContentProps>(), {
  as: 'div',
  forceMount: undefined,
  loop: undefined,
  disableOutsideScroll: undefined,
  sideFlip: undefined,
  alignFlip: undefined,
  avoidCollisions: undefined,
  hideShiftedArrow: undefined,
  hideWhenDetached: undefined,
  disableUpdateOnLayoutShift: undefined,
  prioritizePosition: undefined,
});
const emit = defineEmits<MenuContentEmits>();
const attrs: Record<string, unknown> = useAttrs();

const api = useMenuContent({
  menu: injectMenuContext(),
  forceMount: () => props.forceMount,
  loop: () => props.loop,
  disableOutsideScroll: () => props.disableOutsideScroll,
  keymap: () => props.keymap,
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
  onEntryFocus: event => emit('entryFocus', event),
  onEscapeKeyDown: event => emit('escapeKeyDown', event),
  onPointerDownOutside: event => emit('pointerDownOutside', event),
  onFocusOutside: event => emit('focusOutside', event),
  onInteractOutside: event => emit('interactOutside', event),
  onDismiss: () => emit('dismiss'),
});

provideMenuContentContext(api);
providePopperContentContext(api.popper);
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
