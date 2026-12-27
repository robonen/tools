<script lang="ts">
import type { PopperContentProps } from '../../popper/components/PopperContent.vue';

/**
 * The tooltip, placed against the trigger (on top by default). In the page
 * while open and during its exit animation or transition. Escape and a
 * click outside close it (each emits a cancelable event first). Renders a
 * positioned wrapper with the tooltip inside it (`data-state`, `data-side`,
 * `data-align`, the `--tooltip-*` variables; attributes go on the tooltip)
 * and a hidden `role="tooltip"` label that describes the trigger: its text
 * is `ariaLabel`, else the tooltip's text.
 */
export interface TooltipContentProps extends PopperContentProps {
  /** Keep it rendered while closed too (for your own animations). */
  forceMount?: boolean;
  /** The text screen readers get, for content that isn't plain text. @default the content's text */
  ariaLabel?: string;
}

export interface TooltipContentEmits {
  escapeKeyDown: [event: KeyboardEvent];
  pointerDownOutside: [event: PointerEvent | MouseEvent];
  /** It got its position. */
  placed: [];
}
</script>

<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import { computed, mergeProps, toValue, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { providePopperContentContext } from '../../popper/composables/context';
import { injectTooltipContext } from '../composables/context';
import { useTooltipContent } from '../composables/useTooltipContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TooltipContentProps>(), {
  as: undefined,
  forceMount: undefined,
  sideFlip: undefined,
  alignFlip: undefined,
  avoidCollisions: undefined,
  hideShiftedArrow: undefined,
  hideWhenDetached: undefined,
  disableUpdateOnLayoutShift: undefined,
  prioritizePosition: undefined,
});
const emit = defineEmits<TooltipContentEmits>();
const attrs: Record<string, unknown> = useAttrs();
const tooltip = injectTooltipContext();

const api = useTooltipContent({
  tooltip,
  forceMount: () => props.forceMount,
  ariaLabel: () => props.ariaLabel,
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
});

providePopperContentContext(api.popper);
// `$el` is the tooltip, not the wrapper: a parent's template ref resolves to the element it styles.
defineExpose({ $el: api.element, element: api.element });

const { rendered, labelText, parts: { wrapper, content, label } } = api;
const tag = computed(() => props.as ?? toValue(tooltip.provider.options.content)?.as ?? 'div');

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();
</script>

<template>
  <div v-if="rendered" v-bind="wrapper" :ref="wrapper.ref">
    <TemplateMerge v-if="tag === 'template'" :part="mergeProps(attrs, content)">
      <slot :props="mergeProps(attrs, content)" />
    </TemplateMerge>
    <component :is="tag" v-else v-bind="mergeProps(attrs, content)" :ref="content.ref">
      <slot :props="mergeProps(attrs, content)" />
    </component>
    <span v-bind="label" :ref="label.ref">{{ labelText }}</span>
  </div>
</template>
