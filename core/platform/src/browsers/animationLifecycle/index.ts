export type AnimationLifecycleEvent = 'enter' | 'after-enter' | 'leave' | 'after-leave';

export interface AnimationSettleCallbacks {
  onSettle: () => void;
  onStart?: (animationName: string) => void;
}

/**
 * @name getAnimationName
 * @category Browsers
 * @description Returns the current CSS animation name(s) of an element
 *
 * @since 0.0.5
 */
export function getAnimationName(el: HTMLElement | undefined): string {
  return el ? getComputedStyle(el).animationName || 'none' : 'none';
}

/** Parses a computed list of CSS times (`'0.2s, 150ms'`) into milliseconds. */
function parseTimes(value: string | undefined): number[] {
  if (!value)
    return [0];

  return value.split(',').map((part) => {
    const time = part.trim();
    const number = Number.parseFloat(time);

    if (Number.isNaN(number))
      return 0;

    return time.endsWith('ms') ? number : number * 1000;
  });
}

function hasTransition(style: CSSStyleDeclaration): boolean {
  const property = style.transitionProperty || 'none';

  // `all 0s` is the initial value: a transition needs a property and a duration.
  return property !== 'none' && property !== '' && parseTimes(style.transitionDuration).some(duration => duration > 0);
}

function hasAnimation(style: CSSStyleDeclaration): boolean {
  const name = style.animationName || 'none';
  return name !== 'none' && name !== '';
}

/**
 * @name isAnimatable
 * @category Browsers
 * @description Checks whether an element has a CSS animation, or a CSS transition with a duration
 *
 * @since 0.0.5
 */
export function isAnimatable(el: HTMLElement | undefined): boolean {
  if (!el) return false;

  const style = getComputedStyle(el);

  return hasAnimation(style) || hasTransition(style);
}

/**
 * @name shouldSuspendUnmount
 * @category Browsers
 * @description Determines whether unmounting should be delayed for an exit animation (a new animation name) or a transition (any property with a duration, `all` included)
 *
 * @since 0.0.5
 */
export function shouldSuspendUnmount(el: HTMLElement | undefined, prevAnimationName: string): boolean {
  if (!el) return false;

  const style = getComputedStyle(el);

  if (style.display === 'none') return false;

  if (hasTransition(style)) return true;

  return hasAnimation(style) && prevAnimationName !== (style.animationName || 'none');
}

/**
 * @name getMotionDuration
 * @category Browsers
 * @description The longest finite CSS animation or transition of an element in milliseconds, delays included. A safety timeout for code that waits for `animationend` or `transitionend`, which never fire when nothing actually moves
 *
 * @since 0.0.6
 */
export function getMotionDuration(el: HTMLElement | undefined): number {
  if (!el) return 0;

  const style = getComputedStyle(el);
  let longest = 0;

  if (hasTransition(style)) {
    const durations = parseTimes(style.transitionDuration);
    const delays = parseTimes(style.transitionDelay);

    durations.forEach((duration, index) => {
      longest = Math.max(longest, duration + (delays[index % delays.length] ?? 0));
    });
  }

  if (hasAnimation(style)) {
    const durations = parseTimes(style.animationDuration);
    const delays = parseTimes(style.animationDelay);
    const counts = (style.animationIterationCount || '1').split(',').map(count => Number.parseFloat(count));

    durations.forEach((duration, index) => {
      const count = counts[index % counts.length] ?? 1;

      if (Number.isFinite(count))
        longest = Math.max(longest, duration * count + (delays[index % delays.length] ?? 0));
    });
  }

  return longest;
}

/**
 * @name dispatchAnimationEvent
 * @category Browsers
 * @description Dispatches a non-bubbling custom event on an element for animation lifecycle tracking
 *
 * @since 0.0.5
 */
export function dispatchAnimationEvent(el: HTMLElement | undefined, name: AnimationLifecycleEvent): void {
  el?.dispatchEvent(new CustomEvent(name, { bubbles: false, cancelable: false }));
}

/**
 * @name onAnimationSettle
 * @category Browsers
 * @description Attaches animation/transition end listeners to an element with fill-mode flash prevention. Returns a cleanup function.
 *
 * @since 0.0.5
 */
export function onAnimationSettle(el: HTMLElement, callbacks: AnimationSettleCallbacks): () => void {
  let fillModeTimeoutId: ReturnType<typeof setTimeout> | undefined;

  const handleAnimationEnd = (event: AnimationEvent) => {
    const currentAnimationName = getAnimationName(el);
    const isCurrentAnimation = currentAnimationName.includes(CSS.escape(event.animationName));

    if (event.target === el && isCurrentAnimation) {
      callbacks.onSettle();

      if (fillModeTimeoutId !== undefined) {
        clearTimeout(fillModeTimeoutId);
      }

      const currentFillMode = el.style.animationFillMode;
      el.style.animationFillMode = 'forwards';

      fillModeTimeoutId = setTimeout(() => {
        if (el.style.animationFillMode === 'forwards') {
          el.style.animationFillMode = currentFillMode;
        }
      });
    }
    else if (event.target === el && currentAnimationName === 'none') {
      callbacks.onSettle();
    }
  };

  const handleAnimationStart = (event: AnimationEvent) => {
    if (event.target === el) {
      callbacks.onStart?.(getAnimationName(el));
    }
  };

  const handleTransitionEnd = (event: TransitionEvent) => {
    if (event.target !== el)
      return;

    // With several properties, only the longest one's end means the element settled.
    if (event.type === 'transitionend' && typeof event.elapsedTime === 'number') {
      const longest = Math.max(...parseTimes(getComputedStyle(el).transitionDuration));

      if (event.elapsedTime * 1000 < longest - 1)
        return;
    }

    callbacks.onSettle();
  };

  el.addEventListener('animationstart', handleAnimationStart, { passive: true });
  el.addEventListener('animationcancel', handleAnimationEnd, { passive: true });
  el.addEventListener('animationend', handleAnimationEnd, { passive: true });
  el.addEventListener('transitioncancel', handleTransitionEnd, { passive: true });
  el.addEventListener('transitionend', handleTransitionEnd, { passive: true });

  return () => {
    el.removeEventListener('animationstart', handleAnimationStart);
    el.removeEventListener('animationcancel', handleAnimationEnd);
    el.removeEventListener('animationend', handleAnimationEnd);
    el.removeEventListener('transitioncancel', handleTransitionEnd);
    el.removeEventListener('transitionend', handleTransitionEnd);

    if (fillModeTimeoutId !== undefined) {
      clearTimeout(fillModeTimeoutId);
    }
  };
}
