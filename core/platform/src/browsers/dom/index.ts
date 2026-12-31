/**
 * @name isEventTarget
 * @category Browsers
 * @description Type guard for a value that is itself an {@link EventTarget}
 * (e.g. `window`, `document`, or an element) — i.e. it can be attached to
 * directly rather than unwrapped from a ref/getter first.
 *
 * @param {unknown} value The value to test
 * @returns {boolean} `true` when `value` is a non-null object exposing `addEventListener`
 *
 * @example
 * if (isEventTarget(target))
 *   target.addEventListener('click', onClick);
 *
 * @since 0.0.5
 */
export function isEventTarget(value: unknown): value is EventTarget {
  return typeof value === 'object' && value !== null && 'addEventListener' in value;
}

/**
 * @name getOwnerDocument
 * @category Browsers
 * @description Returns the live `Document` owning `el` (iframe-safe), falling
 * back to the global `document` when `el` is nullish or belongs to an inert
 * `<template>` document (`defaultView === null`), or `null` during SSR.
 *
 * @param {Node | null} [el] Element or node
 * @returns {Document | null} Owning document, or `null` on the server
 *
 * @since 0.0.6
 */
export function getOwnerDocument(el?: Node | null): Document | null {
  const owner = el?.ownerDocument;
  if (owner?.defaultView)
    return owner;
  return typeof document !== 'undefined' ? document : owner ?? null;
}

/**
 * @name getOwnerWindow
 * @category Browsers
 * @description Returns the `Window` owning `el` (iframe-safe), falling back to
 * `globalThis.window` or `null` during SSR.
 *
 * @param {Node | null} [el] Element or node
 * @returns {Window | null} Owning window, or `null` on the server
 *
 * @since 0.0.6
 */
export function getOwnerWindow(el?: Node | null): Window | null {
  return el?.ownerDocument?.defaultView ?? globalThis.window ?? null;
}

/**
 * @name byDocumentOrder
 * @category Browsers
 * @description Comparator sorting DOM nodes into tree/document order using
 * `Node.compareDocumentPosition`. Safe with `null`/`undefined` inputs.
 *
 * @param {Node | null | undefined} a First node
 * @param {Node | null | undefined} b Second node
 * @returns {number} `-1` if `a` precedes `b`, `1` if `a` follows `b`, `0` if equal or missing
 *
 * @since 0.0.6
 */
export function byDocumentOrder(a: Node | null | undefined, b: Node | null | undefined): number {
  if (!a || !b || a === b)
    return 0;

  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

/**
 * @name capturePointer
 * @category Browsers
 * @description Calls `el.setPointerCapture(pointerId)`, swallowing the error
 * thrown when there is no active live pointer for that id (synthetic events).
 *
 * @param {Element | null | undefined} el Target element
 * @param {number} pointerId Pointer event id
 *
 * @since 0.0.6
 */
export function capturePointer(el: Element | null | undefined, pointerId: number): void {
  try {
    el?.setPointerCapture?.(pointerId);
  }
  catch {
    // No active pointer for this id (e.g. synthetic PointerEvent in tests).
  }
}

/**
 * @name releasePointer
 * @category Browsers
 * @description Calls `el.releasePointerCapture(pointerId)`, swallowing the
 * error thrown when the pointer was already released.
 *
 * @param {Element | null | undefined} el Target element
 * @param {number} pointerId Pointer event id
 *
 * @since 0.0.6
 */
export function releasePointer(el: Element | null | undefined, pointerId: number): void {
  try {
    el?.releasePointerCapture?.(pointerId);
  }
  catch {
    // Pointer was already released or synthetic.
  }
}

/** Coalesced single-frame `requestAnimationFrame` scheduler returned by {@link createRafScheduler}. */
export interface RafScheduler<Args extends unknown[] = []> {
  /** Queue `fn(...args)` for the next animation frame; repeated calls before the frame overwrite `args`. */
  schedule: (...args: Args) => void;
  /** Cancel any pending frame and synchronously invoke `fn` with the latest queued args if pending. */
  flush: () => void;
  /** Cancel any pending frame and discard queued args. */
  cancel: () => void;
  /** Whether a frame callback is currently pending. */
  isScheduled: () => boolean;
}

/**
 * @name createRafScheduler
 * @category Browsers
 * @description Coalesces high-frequency calls (e.g. `pointermove`, `wheel`) to
 * at most one invocation per animation frame with the latest arguments, with
 * synchronous `flush()` (for `pointerup`) and `cancel()` (for teardown).
 *
 * @param {(...args: Args) => void} fn Callback executed once per frame
 * @returns {RafScheduler<Args>} `schedule`, `flush`, `cancel`, and `isScheduled`
 *
 * @since 0.0.6
 */
export function createRafScheduler<Args extends unknown[] = []>(fn: (...args: Args) => void): RafScheduler<Args> {
  let rafId: number | null = null;
  let pendingArgs: Args | null = null;

  function run() {
    rafId = null;
    if (pendingArgs === null)
      return;
    const args = pendingArgs;
    pendingArgs = null;
    fn(...args);
  }

  function schedule(...args: Args) {
    pendingArgs = args;
    if (rafId !== null)
      return;
    if (typeof requestAnimationFrame === 'function')
      rafId = requestAnimationFrame(run);
    else
      run();
  }

  function cancel() {
    if (rafId !== null && typeof cancelAnimationFrame === 'function')
      cancelAnimationFrame(rafId);
    rafId = null;
    pendingArgs = null;
  }

  function flush() {
    if (rafId !== null && typeof cancelAnimationFrame === 'function')
      cancelAnimationFrame(rafId);
    run();
  }

  return {
    schedule,
    flush,
    cancel,
    isScheduled: () => rafId !== null,
  };
}
