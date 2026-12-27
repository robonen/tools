<script lang="ts">
import type { SwipeDirection } from '../composables/utils';

/**
 * Top-level toast coordinator providing shared defaults (`label`, `duration`,
 * swipe gesture options), collection ordering, and pause/Escape state to
 * descendant `ToastRoot` and `ToastViewport` instances.
 */
export interface ToastProviderProps {
  /** Accessible label for the toast region and screen-reader announcements. @default 'Notifications' */
  label?: string;
  /** Default auto-dismiss duration in ms (`Infinity` disables auto-dismiss). @default 5000 */
  duration?: number;
  /** Swipe direction that dismisses a toast. @default 'right' */
  swipeDirection?: SwipeDirection;
  /** Minimum swipe distance in px to dismiss. @default 50 */
  swipeThreshold?: number;
  /** Disable swipe-to-dismiss gestures across all toasts. @default false */
  disableSwipe?: boolean;
}
</script>

<script setup lang="ts">
import { provideToastProviderContext } from '../composables/context';
import { useToastProvider } from '../composables/useToastProvider';

const props = withDefaults(defineProps<ToastProviderProps>(), {
  label: undefined,
  duration: undefined,
  swipeDirection: undefined,
  swipeThreshold: undefined,
  disableSwipe: undefined,
});

const api = useToastProvider({
  label: () => props.label,
  duration: () => props.duration,
  swipeDirection: () => props.swipeDirection,
  swipeThreshold: () => props.swipeThreshold,
  disableSwipe: () => props.disableSwipe,
});

provideToastProviderContext(api);

defineSlots<{
  default?: () => unknown;
}>();
</script>

<template>
  <slot />
</template>
