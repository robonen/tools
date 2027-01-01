import { tryOnScopeDispose } from '@/composables/lifecycle/tryOnScopeDispose';
import { isClient } from '@robonen/platform/multi';
import type { VoidFunction } from '@robonen/stdlib';
import { noop } from '@robonen/stdlib';

export interface BodyScrollLockOptions {
  /**
   * Compensate the removed scrollbar with right padding on `document.body`.
   * - `true`: add measured scrollbar width (skipped when CSS `scrollbar-gutter: stable`
   *   or `html { overflow-y: scroll }` already reserves the gutter).
   * - `number`: add explicit pixels to computed `padding-right`.
   * - `string`: assign explicit CSS length (e.g. `'1rem'`).
   * - `false`: do not modify `padding-right`.
   */
  padding?: boolean | number | string;
  /**
   * Compensate the removed scrollbar with right margin on `document.body`.
   * Same value semantics as `padding`.
   */
  margin?: boolean | number | string;
}

interface LockState {
  refs: number;
  originalOverflow: string;
  originalPaddingRight: string;
  originalMarginRight: string;
  originalTouchAction: string;
}

let state: LockState | null = null;

const STABLE_GUTTER_RE = /\bstable\b/;

function reservesScrollbarSpace(documentElement: HTMLElement, body: HTMLElement): boolean {
  const htmlStyle = globalThis.getComputedStyle(documentElement);
  const htmlGutter = htmlStyle.scrollbarGutter || documentElement.style.scrollbarGutter || '';
  if (STABLE_GUTTER_RE.test(htmlGutter)) return true;

  const bodyGutter = globalThis.getComputedStyle(body).scrollbarGutter || body.style.scrollbarGutter || '';
  if (STABLE_GUTTER_RE.test(bodyGutter)) return true;

  // When `html` forces a permanent vertical scrollbar, locking `body` overflow
  // does not remove the viewport scrollbar.
  return htmlStyle.overflowY === 'scroll';
}

function resolveSpacing(
  spec: boolean | number | string | undefined,
  currentComputedPx: string,
  measuredWidth: number,
): string | null {
  if (spec === undefined || spec === false) return null;
  if (typeof spec === 'string') return spec;

  const delta = spec === true ? measuredWidth : spec;
  if (delta <= 0) return null;

  const base = Number.parseFloat(currentComputedPx) || 0;
  return `${base + delta}px`;
}

function acquire(options: boolean | BodyScrollLockOptions = true): VoidFunction {
  if (!isClient) return noop;

  if (!state) {
    const { body, documentElement } = document;
    const rawGap = Math.max(0, globalThis.innerWidth - documentElement.clientWidth);
    const effectiveGap = rawGap > 0 && !reservesScrollbarSpace(documentElement, body) ? rawGap : 0;

    state = {
      refs: 0,
      originalOverflow: body.style.overflow,
      originalPaddingRight: body.style.paddingRight,
      originalMarginRight: body.style.marginRight,
      originalTouchAction: body.style.touchAction,
    };

    const paddingSpec = typeof options === 'boolean'
      ? options
      : (options.padding ?? (options.margin === undefined));
    const marginSpec = typeof options === 'boolean' ? false : options.margin;

    if (paddingSpec || marginSpec) {
      const bodyStyle = globalThis.getComputedStyle(body);
      const nextPadding = resolveSpacing(paddingSpec, bodyStyle.paddingRight, effectiveGap);
      const nextMargin = resolveSpacing(marginSpec, bodyStyle.marginRight, effectiveGap);

      if (nextPadding !== null) body.style.paddingRight = nextPadding;
      if (nextMargin !== null) body.style.marginRight = nextMargin;
    }

    body.style.overflow = 'hidden';
    body.style.touchAction = 'none';
  }

  state.refs++;

  let released = false;
  const release = () => {
    if (released || !state) return;
    released = true;
    state.refs--;

    if (state.refs === 0) {
      document.body.style.overflow = state.originalOverflow;
      document.body.style.paddingRight = state.originalPaddingRight;
      document.body.style.marginRight = state.originalMarginRight;
      document.body.style.touchAction = state.originalTouchAction;
      state = null;
    }
  };

  tryOnScopeDispose(release);
  return release;
}

/**
 * @name useBodyScrollLock
 * @category Sensors
 * @description Reference-counted body scroll lock. Safe to invoke from multiple
 * concurrent modals — the lock releases only after all holders release. Preserves
 * the original overflow/padding/margin/touch-action values and compensates for
 * scrollbar removal unless CSS `scrollbar-gutter: stable` (or `html { overflow-y: scroll }`)
 * already reserves the gutter.
 *
 * @param {boolean | BodyScrollLockOptions} [options=true] Compensation strategy (`false` disables compensation).
 * @returns {VoidFunction} Release function. Idempotent — call once per acquire.
 *
 * @since 0.0.14
 */
export function useBodyScrollLock(options: boolean | BodyScrollLockOptions = true): VoidFunction {
  return acquire(options);
}
