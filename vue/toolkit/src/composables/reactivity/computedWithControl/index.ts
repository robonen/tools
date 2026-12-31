import { ReactiveEffect, computed, effectScope, shallowRef, watch } from 'vue';
import type {
  ComputedGetter,
  ComputedRef,
  MultiWatchSources,
  WatchOptions,
  WatchSource,
  WatchStopHandle,
  WritableComputedOptions,
  WritableComputedRef,
} from 'vue';
import { isFunction } from '@robonen/stdlib';

/**
 * Run `fn` inside a detached, immediately-disposed `ReactiveEffect` so reactive
 * reads inside `fn` never leak into an enclosing `computed`/`watchEffect` and
 * leave zero lingering dependency links behind.
 */
function runUntracked<T>(fn: () => T): T {
  const scope = effectScope(true);
  try {
    return scope.run(() => new ReactiveEffect(fn).run()) as T;
  }
  finally {
    scope.stop();
  }
}

export interface ComputedWithControlExtra<T> {
  /**
   * Force the computed value to recompute on next access and notify subscribers.
   */
  trigger: () => void;

  /**
   * Read the current value without recomputing or registering reactive tracking.
   *
   * Returns the last cached value. If the value has never been computed it is
   * computed once (lazily) without tracking.
   */
  peek: () => T;

  /**
   * Stop watching the controlled dependency source.
   *
   * After calling this the value only updates via {@link ComputedWithControlExtra.trigger} or a manual set.
   */
  stop: WatchStopHandle;
}

export type ComputedRefWithControl<T>
  = ComputedRef<T> & ComputedWithControlExtra<T>;

export type WritableComputedRefWithControl<T>
  = WritableComputedRef<T> & ComputedWithControlExtra<T>;

export type ComputedWithControlRef<T>
  = ComputedRefWithControl<T> | WritableComputedRefWithControl<T>;

/**
 * @name computedWithControl
 * @category Reactivity
 * @description A computed ref whose recomputation is driven only by an
 * explicitly declared dependency `source`, plus a manual `.trigger()`. Backed
 * by a Vue `computed` keyed on a `shallowRef` version with untracked getter
 * isolation, so the getter stays lazy, suppresses downstream triggers when
 * returning an `Object.is`-equal value (or `prev`), and never leaks undeclared
 * reactive reads. Also exposes `.peek()` (untracked read) and `.stop()`
 * (detach the source watcher).
 *
 * @param {WatchSource | MultiWatchSources} source The dependency (or array of dependencies) that controls recomputation
 * @param {ComputedGetter<T> | WritableComputedOptions<T>} fn A getter, or a `{ get, set }` object for a writable computed
 * @param {WatchOptions} [options={}] Watch options forwarded to the internal watcher (`flush` defaults to `'sync'`)
 * @returns {ComputedWithControlRef<T>} A computed ref extended with `trigger`/`peek`/`stop`
 *
 * @example
 * const source = ref(0);
 * const unrelated = ref('a');
 * // only recomputes when `source` changes, not when `unrelated` does
 * const result = computedWithControl(source, () => source.value + unrelated.value.length);
 *
 * @example
 * // manual control: recompute on demand
 * let counter = 0;
 * const value = computedWithControl(() => {}, () => counter);
 * counter = 10;
 * value.trigger(); // value.value is now 10
 *
 * @example
 * // writable computed with controlled dependency
 * const base = ref(1);
 * const doubled = computedWithControl(base, {
 *   get: () => base.value * 2,
 *   set: (v) => { base.value = v / 2; },
 * });
 *
 * @since 0.0.14
 */
export function computedWithControl<T>(
  source: WatchSource | MultiWatchSources,
  fn: ComputedGetter<T>,
  options?: WatchOptions,
): ComputedRefWithControl<T>;
export function computedWithControl<T>(
  source: WatchSource | MultiWatchSources,
  fn: WritableComputedOptions<T>,
  options?: WatchOptions,
): WritableComputedRefWithControl<T>;
export function computedWithControl<T>(
  source: WatchSource | MultiWatchSources,
  fn: ComputedGetter<T> | WritableComputedOptions<T>,
  options: WatchOptions = {},
): ComputedWithControlRef<T> {
  const version = shallowRef(0);
  const get = isGetter(fn) ? fn : fn.get;
  const set = isGetter(fn) ? undefined : fn.set;

  // Backed by a real Vue `computed` keyed on `version` so:
  // 1) evaluation stays lazy until `.value`/`.peek()` is read;
  // 2) returning an `Object.is`-equal value (or `prev`) suppresses downstream
  //    triggers in both Vue 3.5 and Vue 3.6;
  // 3) `runUntracked` isolates `get` so undeclared reactive reads never leak
  //    into this computed or any outer effect.
  const getter: ComputedGetter<T> = (prev) => {
    void version.value;
    return runUntracked(() => get(prev));
  };

  const result = (set
    ? computed<T>({ get: getter, set })
    : computed<T>(getter)) as ComputedWithControlRef<T>;

  function trigger(): void {
    version.value++;
  }

  const stop = watch(source, trigger, { flush: 'sync', ...options });

  result.trigger = trigger;
  result.peek = () => runUntracked(() => result.value);
  result.stop = stop;

  return result;
}

function isGetter<T>(
  fn: ComputedGetter<T> | WritableComputedOptions<T>,
): fn is ComputedGetter<T> {
  return isFunction(fn);
}

/**
 * @name controlledComputed
 * @category Reactivity
 * @description Alias of {@link computedWithControl}.
 *
 * @since 0.0.14
 */
export const controlledComputed = computedWithControl;
