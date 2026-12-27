<script lang="ts">
import type { TooltipContentDefaults } from '../composables/useTooltipContent';

/**
 * Settings for the tooltips inside it, and their hover rhythm: the first one
 * waits for `delayDuration`, then the next ones open at once while the
 * pointer moves along (for `skipDelayDuration` after one closes). Wrap the
 * app or a toolbar in it. Renders no element. A tooltip outside a provider
 * keeps its own rhythm.
 */
export interface TooltipProviderProps {
  /** The delay (ms) before a tooltip opens on hover. @default 700 */
  delayDuration?: number;
  /** For this long (ms) after a tooltip closes, the next one opens at once. @default 300 */
  skipDelayDuration?: number;
  /** The pointer leaving the trigger closes the tooltip (it can't be hovered). @default false */
  disableHoverableContent?: boolean;
  /** Pressing the trigger doesn't close the tooltip. @default false */
  disableClosingTrigger?: boolean;
  /** No tooltip opens. @default false */
  disabled?: boolean;
  /** Only keyboard focus opens a tooltip. @default false */
  ignoreNonKeyboardFocus?: boolean;
  /** Defaults for every `TooltipContent` (placement, `ariaLabel`, …); a content's own props win. */
  content?: TooltipContentDefaults;
}
</script>

<script setup lang="ts">
import { provideTooltipProviderContext } from '../composables/context';
import { useTooltipProvider } from '../composables/useTooltipProvider';

const props = withDefaults(defineProps<TooltipProviderProps>(), {
  disableHoverableContent: undefined,
  disableClosingTrigger: undefined,
  disabled: undefined,
  ignoreNonKeyboardFocus: undefined,
});

provideTooltipProviderContext(useTooltipProvider({
  delayDuration: () => props.delayDuration,
  skipDelayDuration: () => props.skipDelayDuration,
  disableHoverableContent: () => props.disableHoverableContent,
  disableClosingTrigger: () => props.disableClosingTrigger,
  disabled: () => props.disabled,
  ignoreNonKeyboardFocus: () => props.ignoreNonKeyboardFocus,
  content: () => props.content,
}));
</script>

<template>
  <slot />
</template>
