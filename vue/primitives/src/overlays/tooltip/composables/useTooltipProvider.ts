import type { MaybeRefOrGetter } from 'vue';
import type { TooltipContentDefaults } from './useTooltipContent';
import { onScopeDispose, shallowRef, toValue } from 'vue';

export interface UseTooltipProviderOptions {
  /** The delay (ms) before a tooltip opens on hover. @default 700 */
  delayDuration?: MaybeRefOrGetter<number | undefined>;
  /** For this long (ms) after a tooltip closes, the next one opens at once. @default 300 */
  skipDelayDuration?: MaybeRefOrGetter<number | undefined>;
  /** The pointer leaving the trigger closes the tooltip (it can't be hovered). @default false */
  disableHoverableContent?: MaybeRefOrGetter<boolean | undefined>;
  /** Pressing the trigger doesn't close the tooltip. @default false */
  disableClosingTrigger?: MaybeRefOrGetter<boolean | undefined>;
  /** No tooltip opens. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Only keyboard focus opens a tooltip (not focus after a click or a window switch). @default false */
  ignoreNonKeyboardFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** Defaults for every tooltip's content (placement, `ariaLabel`, …); a tooltip's own options win. */
  content?: MaybeRefOrGetter<TooltipContentDefaults | undefined>;
}

/**
 * Settings shared by a group of tooltips, and their hover rhythm: the first
 * one waits for `delayDuration`, and while one is open (or just closed, for
 * `skipDelayDuration`) the next opens at once, as the pointer runs along a
 * toolbar. A tooltip without a provider gets its own.
 */
export function useTooltipProvider(options: UseTooltipProviderOptions = {}) {
  /** Whether the next tooltip waits for the delay. */
  const isOpenDelayed = shallowRef(true);
  /** The pointer is crossing from a trigger to its tooltip, or back. */
  const isPointerInTransit = shallowRef(false);
  let skipTimer: ReturnType<typeof setTimeout> | undefined;

  onScopeDispose(() => clearTimeout(skipTimer));

  return {
    options,
    isOpenDelayed,
    isPointerInTransit,
    /** A tooltip opened: the next opens at once. */
    onOpen() {
      clearTimeout(skipTimer);
      isOpenDelayed.value = false;
    },
    /** A tooltip closed: the next waits again after `skipDelayDuration`. */
    onClose() {
      clearTimeout(skipTimer);
      skipTimer = setTimeout(() => {
        isOpenDelayed.value = true;
      }, toValue(options.skipDelayDuration) ?? 300);
    },
  };
}

export type UseTooltipProviderReturn = ReturnType<typeof useTooltipProvider>;
