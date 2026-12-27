import type { MaybeRefOrGetter, Ref, ShallowRef } from 'vue';
import type { SwipeDirection } from './utils';
import { computed, shallowRef, toValue } from 'vue';
import { useCollection } from '../../../core/behaviors/useCollection';

export interface UseToastProviderOptions {
  /** Accessible label for the toast region and screen-reader announcements. @default 'Notifications' */
  label?: MaybeRefOrGetter<string | undefined>;
  /** Default auto-dismiss duration in ms (`Infinity` disables auto-dismiss). @default 5000 */
  duration?: MaybeRefOrGetter<number | undefined>;
  /** Swipe direction that dismisses a toast. @default 'right' */
  swipeDirection?: MaybeRefOrGetter<SwipeDirection | undefined>;
  /** Minimum swipe distance in px to dismiss. @default 50 */
  swipeThreshold?: MaybeRefOrGetter<number | undefined>;
  /** Disable swipe-to-dismiss gestures across all toasts. @default false */
  disableSwipe?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Top-level toast coordinator: holds shared settings (`label`, `duration`,
 * swipe gesture options), owns the Vapor-ready `useCollection` registry for
 * newest-first Tab ordering, and shares pause/Escape state across toasts and
 * `ToastViewport`.
 */
export function useToastProvider(options: UseToastProviderOptions = {}) {
  const initialLabel = toValue(options.label);
  if (typeof initialLabel === 'string' && initialLabel.trim() === '')
    throw new Error('Invalid prop `label` supplied to `ToastProvider`. Expected a non-empty string.');

  const label = computed<string>(() => {
    const raw = toValue(options.label);
    if (typeof raw === 'string' && raw.trim() === '')
      throw new Error('Invalid prop `label` supplied to `ToastProvider`. Expected a non-empty string.');
    return raw ?? 'Notifications';
  });

  const duration = computed<number>(() => toValue(options.duration) ?? 5000);
  const swipeDirection = computed<SwipeDirection>(() => toValue(options.swipeDirection) ?? 'right');
  const swipeThreshold = computed<number>(() => toValue(options.swipeThreshold) ?? 50);
  const disableSwipe = computed<boolean>(() => toValue(options.disableSwipe) === true);

  const collection = useCollection<string>();
  const toastCount = shallowRef(0);
  const viewportElement = shallowRef<HTMLElement | null>(null);
  const isFocusedToastEscapeKeyDownRef = shallowRef(false);
  const isClosePausedRef = shallowRef(false);

  function onViewportChange(el: HTMLElement | null | undefined): void {
    viewportElement.value = el ?? null;
  }

  function onToastAdd(): void {
    toastCount.value++;
  }

  function onToastRemove(): void {
    toastCount.value = Math.max(0, toastCount.value - 1);
  }

  return {
    label,
    duration,
    swipeDirection,
    swipeThreshold,
    disableSwipe,
    collection,
    toastCount: toastCount as Ref<number>,
    viewportElement: viewportElement as ShallowRef<HTMLElement | null>,
    /** Legacy alias matching `viewportElement`. */
    viewportRef: viewportElement as ShallowRef<HTMLElement | null>,
    isFocusedToastEscapeKeyDownRef: isFocusedToastEscapeKeyDownRef as Ref<boolean>,
    isClosePausedRef: isClosePausedRef as Ref<boolean>,
    onViewportChange,
    onToastAdd,
    onToastRemove,
  };
}

export type UseToastProviderReturn = ReturnType<typeof useToastProvider>;
