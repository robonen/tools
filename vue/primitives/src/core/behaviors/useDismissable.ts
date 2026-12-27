import type { MaybeRefOrGetter, Ref } from 'vue';
import type { DismissableLayerElement } from './dismissableStack';
import { useClickOutside, useEscapeKey, useEventListener } from '@robonen/vue';
import { computed, effectScope, onWatcherCleanup, toValue, watch } from 'vue';
import { dismissableLayerStack, dismissableLayerVersion } from './dismissableStack';

export type DismissReason = 'escape' | 'outside';

export interface UseDismissableOptions {
  /** The layer element; the layer is active while it is bound. */
  element: Readonly<Ref<HTMLElement | null>>;
  /**
   * Block pointer events outside the layer: the page gets
   * `pointer-events: none` and the layer (and layers above it) stay
   * interactive. For modal layers.
   */
  disableOutsidePointerEvents?: MaybeRefOrGetter<boolean | undefined>;
  /** Escape pressed while this is the top layer. `preventDefault()` keeps it open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** A pointer went down outside. `preventDefault()` keeps it open. */
  onPointerDownOutside?: (event: PointerEvent | MouseEvent) => void;
  /** Focus moved outside. `preventDefault()` keeps it open. */
  onFocusOutside?: (event: FocusEvent) => void;
  /** Either of the two above, called first. `preventDefault()` keeps it open. */
  onInteractOutside?: (event: PointerEvent | MouseEvent | FocusEvent) => void;
  /** Escape or an outside interaction nobody prevented. */
  onDismiss: (reason: DismissReason, event: Event) => void;
}

/** Escape handlers of the active layers. */
const escapeHandlers = new WeakMap<DismissableLayerElement, (event: KeyboardEvent) => void>();
let escapeUsers = 0;
let escapeScope: ReturnType<typeof effectScope> | undefined;

/**
 * One Escape listener for every active layer, routed to the top of the layer
 * stack: the toolkit's Escape stack calls the handler registered last, which
 * is not the top layer when a parent and a child open together. Runs in a
 * detached scope so closing the first layer does not dispose the shared listener
 * while a second layer is still open.
 */
function listenForEscape(): () => void {
  if (escapeUsers++ === 0) {
    escapeScope = effectScope(true);
    escapeScope.run(() => {
      useEscapeKey((event) => {
        const top = dismissableLayerStack.top();

        if (top)
          escapeHandlers.get(top)?.(event);
      });
    });
  }

  return () => {
    if (--escapeUsers === 0) {
      escapeScope?.stop();
      escapeScope = undefined;
    }
  };
}

/** The page's own `pointer-events`, saved while a modal layer blocks it. */
const blockedBodies = new WeakMap<HTMLElement, string>();

/** Calls `handler` and tells whether it called `preventDefault()` (also on events that are not cancelable). */
function prevented<E extends Event>(event: E, handler: ((event: E) => void) | undefined): boolean {
  if (!handler)
    return false;

  let called = false;
  const original = event.preventDefault;
  event.preventDefault = () => {
    called = true;
    original.call(event);
  };

  try {
    handler(event);
  }
  finally {
    event.preventDefault = original;
  }

  return called || event.defaultPrevented;
}

/**
 * Dismissal of a transient layer (dialog, popover, menu): Escape, a pointer
 * down outside, or focus moving outside dismiss it, unless a handler calls
 * `preventDefault()`. Layers share one stack with the legacy components, so
 * only the top one reacts and nested layers close one at a time. Returns the
 * `style` to bind on the layer (it keeps a layer above a modal one
 * interactive).
 */
export function useDismissable(options: UseDismissableOptions) {
  const layer: DismissableLayerElement = { el: null as unknown as HTMLElement, disableOutsidePointerEvents: false };
  let active = false;

  watch(() => toValue(options.disableOutsidePointerEvents) === true, (value) => {
    layer.disableOutsidePointerEvents = value;
    dismissableLayerStack.touch();
  }, { immediate: true });

  // One watcher owns both the stack entry and the page's pointer events, so its
  // cleanup leaves the stack before it decides whether another layer still
  // blocks the page (scope disposal runs watcher cleanups before
  // `onScopeDispose` callbacks).
  watch([options.element, () => toValue(options.disableOutsidePointerEvents) === true] as const, ([el, disabling]) => {
    if (!el)
      return;

    layer.el = el;
    active = true;
    dismissableLayerStack.insert(layer);

    const body = el.ownerDocument.body;

    if (disabling) {
      if (!blockedBodies.has(body))
        blockedBodies.set(body, body.style.pointerEvents);

      body.style.pointerEvents = 'none';
    }

    onWatcherCleanup(() => {
      active = false;
      dismissableLayerStack.remove(layer);

      if (blockedBodies.has(body) && !dismissableLayerStack.anyDisabling()) {
        body.style.pointerEvents = blockedBodies.get(body)!;
        blockedBodies.delete(body);
      }
    });
  }, { immediate: true, flush: 'post' });

  const isTop = () => active && dismissableLayerStack.isTopmost(layer);

  function onEscape(event: KeyboardEvent) {
    if (!isTop() || prevented(event, options.onEscapeKeyDown))
      return;

    options.onDismiss('escape', event);
  }

  function onPointerOutside(event: PointerEvent | MouseEvent) {
    if (!isTop() || prevented(event, options.onInteractOutside) || prevented(event, options.onPointerDownOutside))
      return;

    options.onDismiss('outside', event);
  }

  function onFocusIn(event: FocusEvent) {
    const el = options.element.value;
    const target = event.target as Node | null;

    if (!el || !target || el.contains(target) || dismissableLayerStack.isInBranch(target) || !isTop())
      return;

    if (prevented(event, options.onInteractOutside) || prevented(event, options.onFocusOutside))
      return;

    options.onDismiss('outside', event);
  }

  // Listeners only while the layer is in the page: Escape goes to the handler
  // registered last, so registering on activation keeps it in step with the
  // layer stack, and closed layers cost nothing.
  watch(options.element, (el) => {
    if (!el)
      return;

    escapeHandlers.set(layer, onEscape);

    const stops = [
      listenForEscape(),
      useClickOutside(options.element, onPointerOutside, { ignore: () => dismissableLayerStack.getBranches() }),
      useEventListener(el.ownerDocument, 'focusin', onFocusIn),
    ];

    onWatcherCleanup(() => {
      escapeHandlers.delete(layer);

      for (const stop of stops)
        stop();
    });
  }, { immediate: true, flush: 'post' });

  const style = computed(() => {
    void dismissableLayerVersion.value;
    const pointerEvents = active ? dismissableLayerStack.pointerEventsFor(layer) : undefined;

    return pointerEvents ? { pointerEvents } : undefined;
  });

  return {
    /** Bind on the layer: keeps it interactive above a modal layer. */
    style,
    /** Whether this is the top layer. */
    isTop,
  };
}

export type UseDismissableReturn = ReturnType<typeof useDismissable>;
