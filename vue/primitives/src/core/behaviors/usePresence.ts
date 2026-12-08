import type { MaybeRefOrGetter, Ref } from 'vue';
import type { MaybeElement } from '@robonen/vue';
import {
  dispatchAnimationEvent,
  getAnimationName,
  getMotionDuration,
  onAnimationSettle,
  shouldSuspendUnmount,
} from '@robonen/platform/browsers';
import { tryOnScopeDispose, unrefElement } from '@robonen/vue';
import { computed, onWatcherCleanup, readonly, shallowRef, toValue, watch } from 'vue';

export interface UsePresenceOptions {
  /**
   * Decide whether to wait for an exit motion after the closed state renders
   * (`true`), so motion declared on `[data-state=closed]` is seen. `false`
   * decides at once, on the styles of the open state: only for legacy
   * components whose logic expects the element to leave in the same flush.
   *
   * @default true
   */
  deferLeave?: boolean;
}

export interface UsePresenceReturn {
  /** Whether the element should be in the page: while present, and while its exit animation or transition runs. */
  isPresent: Readonly<Ref<boolean>>;
  /** Binds the animated element (`:ref`). */
  setRef: (v: unknown) => void;
}

/** Extra time over the computed motion before a leave is forced to end. */
const SETTLE_GRACE_MS = 50;

/**
 * Keeps an element mounted until its exit motion ends: a CSS animation that
 * starts on leave, or a CSS transition (any property with a duration, `all`
 * included). When neither `animationend` nor `transitionend` arrives (nothing
 * actually moved), the leave ends after the computed duration anyway.
 * Dispatches `enter`, `after-enter`, `leave` and `after-leave` events on the
 * element.
 */
export function usePresence(
  present: MaybeRefOrGetter<boolean>,
  options: UsePresenceOptions = {},
): UsePresenceReturn {
  const deferLeave = options.deferLeave !== false;
  const node = shallowRef<HTMLElement>();
  const isAnimating = shallowRef(false);
  let prevAnimationName = 'none';
  let fallback: ReturnType<typeof setTimeout> | undefined;

  const isPresent = computed(() => toValue(present) || isAnimating.value);

  const clearFallback = () => {
    if (fallback !== undefined) {
      clearTimeout(fallback);
      fallback = undefined;
    }
  };

  const settle = (el: HTMLElement | undefined) => {
    clearFallback();
    dispatchAnimationEvent(el, `after-${toValue(present) ? 'enter' : 'leave'}`);
    isAnimating.value = false;
  };

  watch(isPresent, (current) => {
    prevAnimationName = current ? getAnimationName(node.value) : 'none';
  });

  // A leave waiting for its decision: the element it started on.
  const leaving = shallowRef<HTMLElement>();

  watch(() => toValue(present), (value, oldValue) => {
    if (value === oldValue) return;

    clearFallback();
    leaving.value = undefined;

    if (value) {
      isAnimating.value = false;
      dispatchAnimationEvent(node.value, 'enter');

      if (getAnimationName(node.value) === 'none') {
        dispatchAnimationEvent(node.value, 'after-enter');
      }

      return;
    }

    const el = node.value;

    if (!el) {
      isAnimating.value = false;
      return;
    }

    if (!deferLeave) {
      decideLeave(el);
      return;
    }

    // The exit motion is declared by the closed state (`[data-state=closed]`),
    // which is only rendered after this change: keep the element, and decide
    // in a post-flush watcher, which runs after that render.
    isAnimating.value = true;
    leaving.value = el;
  }, { flush: 'sync' });

  function decideLeave(el: HTMLElement) {
    dispatchAnimationEvent(el, 'leave');

    if (shouldSuspendUnmount(el, prevAnimationName)) {
      isAnimating.value = true;
      fallback = setTimeout(() => settle(el), getMotionDuration(el) + SETTLE_GRACE_MS);
    }
    else {
      settle(el);
    }
  }

  watch(leaving, (el) => {
    if (!el || toValue(present))
      return;

    leaving.value = undefined;
    decideLeave(el);
  }, { flush: 'post' });

  watch(node, (el) => {
    if (el) {
      const cleanup = onAnimationSettle(el, {
        onSettle: () => settle(el),
        onStart: (animationName) => {
          prevAnimationName = animationName;
        },
      });

      onWatcherCleanup(cleanup);
    }
    else {
      clearFallback();
      isAnimating.value = false;
    }
  });

  tryOnScopeDispose(() => {
    clearFallback();
    isAnimating.value = false;
  });

  function setRef(v: unknown) {
    const el = unrefElement(v as MaybeElement);
    node.value = el instanceof HTMLElement ? el : undefined;
  }

  return {
    isPresent: readonly(isPresent),
    setRef,
  };
}
