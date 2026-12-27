<script lang="ts">
import type { MenuContentEmits, MenuContentProps } from '../../menu';

/**
 * The floating list of a menubar menu (`role="menu"`), placed below its
 * `MenubarTrigger` by default, named by it, and exposing the
 * `--primitives-menubar-*` sizing and origin CSS variables. While open and
 * focused, ArrowLeft and ArrowRight switch to the adjacent menubar menu.
 */
export interface MenubarContentProps extends MenuContentProps {}
export type MenubarContentEmits = MenuContentEmits;
</script>

<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { providePopperContentContext } from '../../../overlays/popper/composables/context';
import { provideMenuContentContext } from '../../menu';
import { injectMenubarMenuContext } from '../composables/context';
import { useMenubarContent } from '../composables/useMenubarContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<MenubarContentProps>(), {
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
const emit = defineEmits<MenubarContentEmits>();
const attrs: Record<string, unknown> = useAttrs();

const api = useMenubarContent({
  menu: injectMenubarMenuContext(),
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
