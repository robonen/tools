export type SwipeDirection = 'up' | 'down' | 'left' | 'right';
export type ToastType = 'foreground' | 'background';

export const VIEWPORT_PAUSE = 'toast.viewportPause';
export const VIEWPORT_RESUME = 'toast.viewportResume';

export const TOAST_SWIPE_START = 'toast.swipeStart';
export const TOAST_SWIPE_MOVE = 'toast.swipeMove';
export const TOAST_SWIPE_CANCEL = 'toast.swipeCancel';
export const TOAST_SWIPE_END = 'toast.swipeEnd';

/** Data attribute marking a subtree skipped by the screen-reader announce harvester. */
export const ANNOUNCE_EXCLUDE_ATTR = 'data-primitives-toast-announce-exclude';
/** Data attribute carrying alternate text announced in place of an excluded subtree. */
export const ANNOUNCE_ALT_ATTR = 'data-primitives-toast-announce-alt';

export interface SwipeEventDetail {
  originalEvent: PointerEvent;
  delta: { x: number; y: number };
}

export type SwipeEvent = { currentTarget: EventTarget & HTMLElement } & Omit<
  CustomEvent<SwipeEventDetail>,
  'currentTarget'
>;

/**
 * Dispatches a cancelable `CustomEvent` on `target` (falling back to
 * `detail.originalEvent.currentTarget`) and invokes `handler` once during
 * dispatch so callers can call `event.preventDefault()`.
 */
export function handleAndDispatchCustomEvent(
  name: string,
  handler: ((event: SwipeEvent) => void) | undefined,
  detail: SwipeEventDetail,
  target?: HTMLElement | null,
): void {
  const host = target ?? (detail.originalEvent.currentTarget as HTMLElement | null);
  if (!host)
    return;

  const event = new CustomEvent(name, {
    bubbles: false,
    cancelable: true,
    detail,
  });

  if (handler)
    host.addEventListener(name, handler as EventListener, { once: true });

  host.dispatchEvent(event);
}

/**
 * Whether `delta` is dominant along `direction`'s axis and exceeds `threshold`.
 */
export function isDeltaInDirection(
  delta: { x: number; y: number },
  direction: SwipeDirection,
  threshold = 0,
): boolean {
  const deltaX = Math.abs(delta.x);
  const deltaY = Math.abs(delta.y);
  const isDeltaX = deltaX > deltaY;

  if (direction === 'left' || direction === 'right')
    return isDeltaX && deltaX > threshold;

  return !isDeltaX && deltaY > threshold;
}

function isHTMLElement(node: Node): node is HTMLElement {
  return node.nodeType === node.ELEMENT_NODE;
}

/**
 * Walks a toast element collecting visible text chunks for a screen-reader live
 * region. Skips `aria-hidden="true"`, `hidden`, and `display: none` subtrees,
 * and replaces `data-primitives-toast-announce-exclude` subtrees with their
 * `data-primitives-toast-announce-alt` text (if any).
 */
export function getAnnounceTextContent(container: HTMLElement): string[] {
  const chunks: string[] = [];

  for (const node of container.childNodes) {
    if (node.nodeType === node.TEXT_NODE && node.textContent)
      chunks.push(node.textContent);

    if (isHTMLElement(node)) {
      const isHidden = node.ariaHidden === 'true'
        || node.getAttribute('aria-hidden') === 'true'
        || node.hidden
        || node.style.display === 'none';
      if (isHidden)
        continue;

      if (node.hasAttribute(ANNOUNCE_EXCLUDE_ATTR)) {
        const altText = node.getAttribute(ANNOUNCE_ALT_ATTR);
        if (altText)
          chunks.push(altText);
      }
      else {
        chunks.push(...getAnnounceTextContent(node));
      }
    }
  }

  return chunks;
}
