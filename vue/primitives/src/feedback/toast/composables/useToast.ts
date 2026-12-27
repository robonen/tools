import type { ChangeDetails, ChangeInit, ChangeSource, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { UseToastProviderReturn } from './useToastProvider';
import type { SwipeEvent, ToastType } from './utils';
import { focus, getActiveElement } from '@robonen/platform/browsers';
import { isClient } from '@robonen/platform/multi';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { HIDDEN_STYLE } from '../../../core/behaviors/useFormControl';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, useElement } from '../../../core/parts';
import {
  ANNOUNCE_EXCLUDE_ATTR,
  TOAST_SWIPE_CANCEL,
  TOAST_SWIPE_END,
  TOAST_SWIPE_MOVE,
  TOAST_SWIPE_START,
  VIEWPORT_PAUSE,
  VIEWPORT_RESUME,
  getAnnounceTextContent,
  handleAndDispatchCustomEvent,
  isDeltaInDirection,
} from './utils';

export type ToastOpenReason = 'timer' | 'close' | 'action' | 'escape' | 'swipe' | 'agent' | 'api';
export type ToastKeyAction = 'close';

const DEFAULT_TOAST_KEYMAP: Record<string, ToastKeyAction> = {
  Escape: 'close',
};

const SWIPE_ACTIVE_STYLE = Object.freeze({
  userSelect: 'none' as const,
  touchAction: 'none' as const,
});

const preventClickOnce = (event: Event) => event.preventDefault();

function setSwipeVar(el: HTMLElement, name: string, value: string | null): void {
  if (value === null)
    el.style.removeProperty(name);
  else
    el.style.setProperty(name, value);
}

export interface UseToastOptions {
  /** Owning `useToastProvider` instance. */
  provider: UseToastProviderReturn;
  /** Controlled open state (`v-model:open`). */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** Initial uncontrolled open state. @default true */
  defaultOpen?: boolean;
  /** Keep rendered while closed (for custom exit animations). @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** Auto-dismiss duration in ms overriding `provider.duration` (`Infinity` disables). */
  duration?: MaybeRefOrGetter<number | undefined>;
  /** Politeness category: `'foreground'` (`assertive`) or `'background'` (`polite`). @default 'background' */
  type?: MaybeRefOrGetter<ToastType | undefined>;
  /** Teleport into `provider.viewportElement` when mounted. @default false */
  toViewport?: MaybeRefOrGetter<boolean | undefined>;
  /** Explicit base id for ARIA wiring. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Custom keyboard mapping overriding `Escape` -> `'close'`. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<ToastKeyAction> | undefined>;
  onBeforeOpenChange?: (open: boolean, details: ChangeDetails<ToastOpenReason>) => void;
  onOpenChange?: (open: boolean, details: ChangeDetails<ToastOpenReason>) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPause?: () => void;
  onResume?: () => void;
  onSwipeStart?: (event: SwipeEvent) => void;
  onSwipeMove?: (event: SwipeEvent) => void;
  onSwipeCancel?: (event: SwipeEvent) => void;
  onSwipeEnd?: (event: SwipeEvent) => void;
}

/**
 * Single toast notification: manages controlled/uncontrolled `open` state,
 * elapsed-time-preserving auto-dismiss timer + `remaining` countdown, `Escape`
 * dismissal with focus return to `ToastViewport`, pointer swipe-to-dismiss,
 * deferred screen-reader live-region announcement, and an agent descriptor.
 */
export function useToast(options: UseToastOptions) {
  const { provider } = options;
  const element = useElement<HTMLElement>();

  const initialType = toValue(options.type) ?? 'background';
  if (initialType !== 'foreground' && initialType !== 'background')
    throw new Error('Invalid prop `type` supplied to `ToastRoot`. Expected `foreground | background`.');

  const toastType = computed<ToastType>(() => {
    const raw = toValue(options.type) ?? 'background';
    if (raw !== 'foreground' && raw !== 'background')
      throw new Error('Invalid prop `type` supplied to `ToastRoot`. Expected `foreground | background`.');
    return raw;
  });

  const toastId = useId(() => toValue(options.id), 'toast');
  const titleId = useId(() => {
    const base = toValue(options.id);
    return base === undefined ? undefined : `${base}-title`;
  }, 'toast-title');
  const descriptionId = useId(() => {
    const base = toValue(options.id);
    return base === undefined ? undefined : `${base}-description`;
  }, 'toast-description');

  const titleCount = shallowRef(0);
  const descriptionCount = shallowRef(0);
  const hasTitle = computed<boolean>(() => titleCount.value > 0);
  const hasDescription = computed<boolean>(() => descriptionCount.value > 0);

  function registerTitle(): () => void {
    titleCount.value++;
    let active = true;
    return () => {
      if (active) {
        active = false;
        titleCount.value--;
      }
    };
  }

  function registerDescription(): () => void {
    descriptionCount.value++;
    let active = true;
    return () => {
      if (active) {
        active = false;
        descriptionCount.value--;
      }
    };
  }

  const openModel = useControllable<boolean, ToastOpenReason>({
    value: options.open,
    defaultValue: options.defaultOpen ?? true,
    onBeforeChange: options.onBeforeOpenChange,
    onChange: options.onOpenChange,
  });

  const open = openModel.value;
  const presence = usePresence(open);
  const rendered = computed<boolean>(() =>
    presence.isPresent.value || toValue(options.forceMount) === true);

  const durationProp = computed<number | undefined>(() => toValue(options.duration));
  const resolvedDuration = computed<number>(() => durationProp.value ?? provider.duration.value);
  const ariaLive = computed<'assertive' | 'polite'>(() =>
    toastType.value === 'foreground' ? 'assertive' : 'polite');
  const shouldTeleport = computed<boolean>(() =>
    toValue(options.toViewport) === true && provider.viewportElement.value !== null);

  const { resolve: resolveKey } = useKeymap(DEFAULT_TOAST_KEYMAP, () => toValue(options.keymap));

  // Elapsed-time-preserving timer + throttled countdown for finite durations.
  let closeTimer: ReturnType<typeof setTimeout> | null = null;
  let rafId = 0;
  let closeTimerStartTime = 0;
  let closeTimerRemaining = resolvedDuration.value;
  const remaining = shallowRef<number>(resolvedDuration.value);

  function stopCountdownRaf(): void {
    if (rafId && isClient) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function startCountdownRaf(): void {
    stopCountdownRaf();
    if (!isClient || !Number.isFinite(closeTimerRemaining) || closeTimerRemaining <= 0)
      return;
    const tick = () => {
      const elapsed = Date.now() - closeTimerStartTime;
      remaining.value = Math.max(closeTimerRemaining - elapsed, 0);
      if (remaining.value > 0 && open.value && !provider.isClosePausedRef.value)
        rafId = requestAnimationFrame(tick);
      else
        rafId = 0;
    };
    rafId = requestAnimationFrame(tick);
  }

  function clearTimer(): void {
    if (closeTimer !== null) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    stopCountdownRaf();
  }

  function startTimer(ms: number): void {
    clearTimer();
    if (ms === Infinity || ms <= 0 || !Number.isFinite(ms))
      return;
    closeTimerStartTime = Date.now();
    closeTimer = setTimeout(() => {
      closeTimer = null;
      stopCountdownRaf();
      openModel.set(false, { reason: 'timer', source: 'api' });
    }, ms);
    startCountdownRaf();
  }

  function setOpen(next: boolean, details?: ChangeInit<ToastOpenReason>): boolean {
    return openModel.set(next, details);
  }

  function close(
    reason: ToastOpenReason = 'close',
    source: ChangeSource = 'user',
    event?: Event,
  ): boolean {
    const el = element.el.value;
    const active = isClient ? getActiveElement() : null;
    if (el && active && el.contains(active) && provider.viewportElement.value)
      focus(provider.viewportElement.value);

    provider.isClosePausedRef.value = false;
    return openModel.set(false, { reason, source, event });
  }

  function pauseTimer(): void {
    if (closeTimer !== null && Number.isFinite(closeTimerRemaining)) {
      const elapsed = Date.now() - closeTimerStartTime;
      closeTimerRemaining = Math.max(closeTimerRemaining - elapsed, 0);
      remaining.value = closeTimerRemaining;
    }
    clearTimer();
    provider.isClosePausedRef.value = true;
    options.onPause?.();
  }

  function resumeTimer(): void {
    provider.isClosePausedRef.value = false;
    if (open.value)
      startTimer(closeTimerRemaining);
    options.onResume?.();
  }

  // Restart timer when reactive duration changes while open and unpaused.
  watch(resolvedDuration, (ms) => {
    closeTimerRemaining = ms;
    remaining.value = ms;
    if (!open.value || provider.isClosePausedRef.value)
      return;
    startTimer(ms);
  });

  watch(open, (isOpen) => {
    if (isOpen) {
      closeTimerRemaining = resolvedDuration.value;
      remaining.value = resolvedDuration.value;
      if (element.el.value && !provider.isClosePausedRef.value)
        startTimer(closeTimerRemaining);
    }
    else {
      clearTimer();
    }
  });

  // Collection registration + active toast counting + initial timer start on DOM mount.
  const collectionEntry = provider.collection.add({ key: () => toastId.value });
  onScopeDispose(() => {
    collectionEntry.remove();
    clearTimer();
  });

  watch(
    element.el,
    (el, _prev, onCleanup) => {
      collectionEntry.bind(el);
      if (!el)
        return;

      provider.onToastAdd();
      if (open.value && !provider.isClosePausedRef.value)
        startTimer(closeTimerRemaining);

      onCleanup(() => {
        provider.onToastRemove();
        clearTimer();
      });
    },
    { immediate: true, flush: 'post' },
  );

  // Subscribe to viewport pause/resume regardless of mount order between ToastRoot and ToastViewport.
  watch(
    () => (element.el.value ? provider.viewportElement.value : null),
    (viewport, _prev, onCleanup) => {
      if (!viewport)
        return;
      viewport.addEventListener(VIEWPORT_PAUSE, pauseTimer);
      viewport.addEventListener(VIEWPORT_RESUME, resumeTimer);
      onCleanup(() => {
        viewport.removeEventListener(VIEWPORT_PAUSE, pauseTimer);
        viewport.removeEventListener(VIEWPORT_RESUME, resumeTimer);
      });
    },
    { immediate: true, flush: 'post' },
  );

  // Deferred screen-reader live-region announcement (double-rAF + 1s fallback).
  const announceChunks = shallowRef<string[]>([]);
  const showAnnounce = shallowRef<boolean>(false);

  watch(
    () => (open.value ? element.el.value : null),
    (el, _prev, onCleanup) => {
      showAnnounce.value = false;
      if (!el || !isClient) {
        announceChunks.value = [];
        return;
      }

      const toChunks = () => {
        const harvested = getAnnounceTextContent(el);
        return harvested.length > 0 ? [`${provider.label.value} `, ...harvested] : [];
      };

      let raf1 = 0;
      let raf2 = 0;
      const reveal = () => {
        announceChunks.value = toChunks();
        showAnnounce.value = announceChunks.value.length > 0;
      };

      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(reveal);
      });
      const fallback = setTimeout(reveal, 1000);

      onCleanup(() => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        clearTimeout(fallback);
        showAnnounce.value = false;
      });
    },
    { immediate: true, flush: 'post' },
  );

  // Swipe-to-dismiss gesture state (non-reactive mutable locals for zero per-move overhead).
  let pointerStart: { x: number; y: number } | null = null;
  let swipeDelta: { x: number; y: number } | null = null;

  function onSwipeStart(event: SwipeEvent): void {
    options.onSwipeStart?.(event);
    if (!event.defaultPrevented)
      event.currentTarget.setAttribute('data-swipe', 'start');
  }

  function onSwipeMove(event: SwipeEvent): void {
    options.onSwipeMove?.(event);
    if (event.defaultPrevented)
      return;
    const { x, y } = event.detail.delta;
    const el = event.currentTarget;
    el.setAttribute('data-swipe', 'move');
    setSwipeVar(el, '--primitives-toast-swipe-move-x', `${x}px`);
    setSwipeVar(el, '--primitives-toast-swipe-move-y', `${y}px`);
  }

  function onSwipeCancel(event: SwipeEvent): void {
    options.onSwipeCancel?.(event);
    if (event.defaultPrevented)
      return;
    const el = event.currentTarget;
    el.setAttribute('data-swipe', 'cancel');
    setSwipeVar(el, '--primitives-toast-swipe-move-x', null);
    setSwipeVar(el, '--primitives-toast-swipe-move-y', null);
    setSwipeVar(el, '--primitives-toast-swipe-end-x', null);
    setSwipeVar(el, '--primitives-toast-swipe-end-y', null);
  }

  function onSwipeEnd(event: SwipeEvent): void {
    options.onSwipeEnd?.(event);
    if (event.defaultPrevented)
      return;
    const { x, y } = event.detail.delta;
    const el = event.currentTarget;
    el.setAttribute('data-swipe', 'end');
    setSwipeVar(el, '--primitives-toast-swipe-move-x', null);
    setSwipeVar(el, '--primitives-toast-swipe-move-y', null);
    setSwipeVar(el, '--primitives-toast-swipe-end-x', `${x}px`);
    setSwipeVar(el, '--primitives-toast-swipe-end-y', `${y}px`);
    openModel.set(false, { reason: 'swipe', source: 'user', event });
  }

  function onPointerDown(event: PointerEvent): void {
    if (provider.disableSwipe.value || event.button !== 0)
      return;
    pointerStart = { x: event.clientX, y: event.clientY };
  }

  function onPointerMove(event: PointerEvent): void {
    if (provider.disableSwipe.value || !pointerStart)
      return;

    const host = element.el.value ?? (event.currentTarget as HTMLElement | null);
    const x = event.clientX - pointerStart.x;
    const y = event.clientY - pointerStart.y;
    const hasStarted = swipeDelta !== null;
    const direction = provider.swipeDirection.value;
    const isHorizontal = direction === 'left' || direction === 'right';
    const clampFn = direction === 'left' || direction === 'up' ? Math.min : Math.max;
    const clampedX = isHorizontal ? clampFn(0, x) : 0;
    const clampedY = !isHorizontal ? clampFn(0, y) : 0;
    const moveStartBuffer = event.pointerType === 'touch' ? 10 : 2;
    const delta = { x: clampedX, y: clampedY };
    const detail = { originalEvent: event, delta };

    if (hasStarted) {
      swipeDelta = delta;
      handleAndDispatchCustomEvent(TOAST_SWIPE_MOVE, onSwipeMove, detail, host);
    }
    else if (isDeltaInDirection(delta, direction, moveStartBuffer)) {
      swipeDelta = delta;
      handleAndDispatchCustomEvent(TOAST_SWIPE_START, onSwipeStart, detail, host);
      (event.target as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
    }
    else if (Math.abs(x) > moveStartBuffer || Math.abs(y) > moveStartBuffer) {
      pointerStart = null;
    }
  }

  function onPointerUp(event: PointerEvent): void {
    if (provider.disableSwipe.value)
      return;

    const delta = swipeDelta;
    const target = event.target as HTMLElement | null;
    if (target?.hasPointerCapture?.(event.pointerId))
      target.releasePointerCapture?.(event.pointerId);

    swipeDelta = null;
    pointerStart = null;

    if (!delta)
      return;

    const host = element.el.value ?? (event.currentTarget as HTMLElement | null);
    const detail = { originalEvent: event, delta };

    if (isDeltaInDirection(delta, provider.swipeDirection.value, provider.swipeThreshold.value))
      handleAndDispatchCustomEvent(TOAST_SWIPE_END, onSwipeEnd, detail, host);
    else
      handleAndDispatchCustomEvent(TOAST_SWIPE_CANCEL, onSwipeCancel, detail, host);

    host?.addEventListener('click', preventClickOnce, { once: true });
  }

  function onKeydown(event: KeyboardEvent): void {
    if (resolveKey(event) !== 'close')
      return;
    options.onEscapeKeyDown?.(event);
    if (!event.defaultPrevented) {
      event.preventDefault();
      provider.isFocusedToastEscapeKeyDownRef.value = true;
      close('escape', 'user', event);
    }
  }

  function setRootRef(v: unknown): void {
    element.setRef(v);
    presence.setRef(v);
  }

  const root = definePart(() => ({
    id: toastId.value,
    role: 'status' as const,
    'aria-live': 'off' as const,
    'aria-atomic': true,
    'aria-labelledby': hasTitle.value ? titleId.value : undefined,
    'aria-describedby': hasDescription.value ? descriptionId.value : undefined,
    tabindex: -1,
    'data-state': open.value ? 'open' : 'closed',
    'data-type': toastType.value,
    'data-swipe-direction': provider.swipeDirection.value,
    'data-primitives-toast-root': '',
    style: provider.disableSwipe.value ? undefined : SWIPE_ACTIVE_STYLE,
    onKeydown,
    onPointerdown: onPointerDown,
    onPointermove: onPointerMove,
    onPointerup: onPointerUp,
    onPointercancel: onPointerUp,
  }), setRootRef);

  const announce = definePart(() => ({
    role: 'status' as const,
    'aria-live': ariaLive.value,
    'aria-atomic': true,
    'data-primitives-toast-announce': '',
    [ANNOUNCE_EXCLUDE_ATTR]: '',
    style: HIDDEN_STYLE,
  }));

  useAgentDescriptor({
    kind: 'toast',
    element: () => element.el.value,
    state: () => ({
      open: open.value,
      type: toastType.value,
    }),
    actions: {
      dismiss: () => {
        close('agent', 'agent');
      },
      setOpen: (next: boolean) => {
        setOpen(next, { reason: next ? 'api' : 'close', source: 'agent' });
      },
    },
    owns: () => [],
  });

  return {
    provider,
    open,
    rendered,
    remaining,
    duration: durationProp,
    resolvedDuration,
    type: toastType,
    ariaLive,
    toastId,
    titleId,
    descriptionId,
    hasTitle,
    hasDescription,
    shouldTeleport,
    showAnnounce,
    announceChunks,
    element: element.el,
    setOpen,
    close,
    onClose: () => { close('close', 'user'); },
    pause: pauseTimer,
    resume: resumeTimer,
    registerTitle,
    registerDescription,
    parts: {
      root,
      announce,
    },
  };
}

export type UseToastReturn = ReturnType<typeof useToast>;
