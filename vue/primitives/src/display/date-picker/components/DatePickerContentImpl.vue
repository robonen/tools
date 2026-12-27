<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import type { DatePickerContentEmits, DatePickerContentProps } from './DatePickerContent.vue';
import { mergeProps } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { providePopperContentContext } from '../../../overlays/popper/composables/context';
import { injectDatePickerContext } from '../composables/context';
import { useDatePickerContent } from '../composables/useDatePickerParts';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<Omit<DatePickerContentProps, 'portal'> & {
  panelAttrs: Record<string, unknown>;
}>(), {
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

const emit = defineEmits<DatePickerContentEmits>();

const picker = injectDatePickerContext();

const api = useDatePickerContent({
  picker,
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

const { rendered, parts: { wrapper, content } } = api;

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();
</script>

<template>
  <div v-if="rendered" v-bind="wrapper" :ref="wrapper.ref">
    <TemplateMerge v-if="as === 'template'" :part="mergeProps(panelAttrs, content)">
      <slot :props="mergeProps(panelAttrs, content)" />
    </TemplateMerge>
    <component :is="as" v-else v-bind="mergeProps(panelAttrs, content)" :ref="content.ref">
      <slot :props="mergeProps(panelAttrs, content)" />
    </component>
  </div>
</template>
