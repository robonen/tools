<script lang="ts">
/**
 * A short description of a control, shown while it is hovered or focused
 * (WAI-ARIA tooltip). Holds the open state (`v-model:open` or
 * `defaultOpen`); it renders no element. Its settings default to the
 * surrounding `TooltipProvider`'s. One tooltip is open at a time.
 */
export interface TooltipRootProps {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  /** The delay (ms) before it opens on hover. @default the provider's, else 700 */
  delayDuration?: number;
  /** The pointer leaving the trigger closes it (it can't be hovered). @default the provider's, else false */
  disableHoverableContent?: boolean;
  /** Pressing the trigger doesn't close it. @default the provider's, else false */
  disableClosingTrigger?: boolean;
  /** It doesn't open. @default the provider's, else false */
  disabled?: boolean;
  /** Only keyboard focus opens it. @default the provider's, else false */
  ignoreNonKeyboardFocus?: boolean;
}

export interface TooltipRootEmits {
  /** The open state changed (`v-model:open`). */
  'update:open': [value: boolean];
}
</script>

<script setup lang="ts">
import { providePopperContext } from '../../popper/composables/context';
import { findTooltipProviderContext, provideTooltipContext } from '../composables/context';
import { useTooltip } from '../composables/useTooltip';

const props = withDefaults(defineProps<TooltipRootProps>(), {
  open: undefined,
  disableHoverableContent: undefined,
  disableClosingTrigger: undefined,
  disabled: undefined,
  ignoreNonKeyboardFocus: undefined,
});
const emit = defineEmits<TooltipRootEmits>();

defineSlots<{
  default?: (props: { open: boolean }) => unknown;
}>();

const api = useTooltip({
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  provider: findTooltipProviderContext() ?? undefined,
  delayDuration: () => props.delayDuration,
  disableHoverableContent: () => props.disableHoverableContent,
  disableClosingTrigger: () => props.disableClosingTrigger,
  disabled: () => props.disabled,
  ignoreNonKeyboardFocus: () => props.ignoreNonKeyboardFocus,
  onChange: open => emit('update:open', open),
});

provideTooltipContext(api);
providePopperContext(api.popper);
defineExpose({ open: api.open });

const { open: isOpen } = api;
</script>

<template>
  <slot :open="isOpen" />
</template>
