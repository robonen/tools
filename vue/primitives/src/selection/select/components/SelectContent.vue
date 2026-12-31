<script lang="ts">
import type { Keymap } from '@robonen/vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { PopperContentProps } from '../../../overlays/popper/components/PopperContent.vue';
import type { SelectPosition } from '../composables/useSelectContent';

/**
 * Floating listbox panel (`role="listbox"`) for `SelectRoot`: supports both
 * MacOS `'item-aligned'` centering and collision-aware `'popper'` placement,
 * modal isolation, roving focus, cycling typeahead, and exit animations.
 */
export interface SelectContentProps extends PopperContentProps {
  /** Positioning mode: `'item-aligned'` or `'popper'`. @default 'item-aligned' */
  position?: SelectPosition;
  /** Keep mounted while closed too. */
  forceMount?: boolean;
  /** Wrap keyboard navigation at the ends of the option list. @default false */
  loop?: boolean;
  /** Block outside pointer events while open. @default `modal` */
  disableOutsidePointerEvents?: boolean;
  /** Lock page scroll while open. @default `modal` */
  disableOutsideScroll?: boolean;
  /** Alias of `disableOutsideScroll`. */
  bodyLock?: boolean;
  /** Key bindings for option navigation. */
  keymap?: Keymap<RovingAction>;
}

export interface SelectContentEmits {
  openAutoFocus: [event: Event];
  closeAutoFocus: [event: Event];
  escapeKeyDown: [event: KeyboardEvent];
  pointerDownOutside: [event: PointerEvent | MouseEvent];
  focusOutside: [event: FocusEvent];
  interactOutside: [event: PointerEvent | MouseEvent | FocusEvent];
  dismiss: [];
  placed: [];
}
</script>

<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { providePopperContentContext } from '../../../overlays/popper/composables/context';
import { forwardPopperOptions } from '../../../overlays/popper/composables/forward';
import { injectSelectContext, provideSelectContentContext } from '../composables/context';
import { useSelectContent } from '../composables/useSelectContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SelectContentProps>(), {
  as: 'div',
  forceMount: undefined,
  loop: undefined,
  disableOutsidePointerEvents: undefined,
  disableOutsideScroll: undefined,
  bodyLock: undefined,
  sideFlip: undefined,
  alignFlip: undefined,
  avoidCollisions: undefined,
  hideShiftedArrow: undefined,
  hideWhenDetached: undefined,
  disableUpdateOnLayoutShift: undefined,
  prioritizePosition: undefined,
});

const emit = defineEmits<SelectContentEmits>();
const attrs: Record<string, unknown> = useAttrs();

const api = useSelectContent({
  select: injectSelectContext(),
  position: () => props.position,
  forceMount: () => props.forceMount,
  loop: () => props.loop,
  disableOutsidePointerEvents: () => props.disableOutsidePointerEvents,
  disableOutsideScroll: () => props.disableOutsideScroll ?? props.bodyLock,
  keymap: () => props.keymap,
  ...forwardPopperOptions(props),
  onPlaced: () => emit('placed'),
  onOpenAutoFocus: event => emit('openAutoFocus', event),
  onCloseAutoFocus: event => emit('closeAutoFocus', event),
  onEscapeKeyDown: event => emit('escapeKeyDown', event),
  onPointerDownOutside: event => emit('pointerDownOutside', event),
  onFocusOutside: event => emit('focusOutside', event),
  onInteractOutside: event => emit('interactOutside', event),
  onDismiss: () => emit('dismiss'),
});

provideSelectContentContext(api);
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
    <div v-else-if="as === 'div'" v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" />
    </div>
    <component :is="as" v-else v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" />
    </component>
  </div>
</template>
