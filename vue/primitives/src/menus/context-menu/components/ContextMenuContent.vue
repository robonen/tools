<script lang="ts">
import type { MenuContentEmits, MenuContentProps } from '../../menu';

/**
 * The floating list of a context menu (`role="menu"`), placed at the pointer
 * where the menu was invoked and exposing the `--primitives-context-menu-*`
 * CSS variables. Cursor-anchored `side`, `sideOffset`, `align`, `arrowPadding`,
 * and `updatePositionStrategy` are fixed by this part; collision and sizing
 * props remain configurable.
 */
export interface ContextMenuContentProps extends Omit<
  MenuContentProps,
  'side' | 'sideOffset' | 'align' | 'arrowPadding' | 'updatePositionStrategy'
> {}
export type ContextMenuContentEmits = MenuContentEmits;
</script>

<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { providePopperContentContext } from '../../../overlays/popper/composables/context';
import { provideMenuContentContext } from '../../menu';
import { injectContextMenuContext } from '../composables/context';
import { useContextMenuContent } from '../composables/useContextMenuContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ContextMenuContentProps>(), {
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
const emit = defineEmits<ContextMenuContentEmits>();
const attrs: Record<string, unknown> = useAttrs();

const api = useContextMenuContent({
  menu: injectContextMenuContext(),
  forceMount: () => props.forceMount,
  loop: () => props.loop,
  disableOutsideScroll: () => props.disableOutsideScroll,
  keymap: () => props.keymap,
  sideFlip: () => props.sideFlip,
  alignOffset: () => props.alignOffset,
  alignFlip: () => props.alignFlip,
  avoidCollisions: () => props.avoidCollisions,
  collisionBoundary: () => props.collisionBoundary,
  collisionPadding: () => props.collisionPadding,
  hideShiftedArrow: () => props.hideShiftedArrow,
  sticky: () => props.sticky,
  hideWhenDetached: () => props.hideWhenDetached,
  positionStrategy: () => props.positionStrategy,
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
