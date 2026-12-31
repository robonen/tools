import type { Ref, WatchStopHandle } from 'vue';
import type { ConfigurableFlush } from '@/types';
import { watchIgnorable } from '@/composables/watch/watchIgnorable';

export type SyncRefDirection = 'ltr' | 'rtl' | 'both';

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

type LtrTransform<L, R> = [L] extends [R]
  ? { ltr?: (left: L) => R }
  : { ltr: (left: L) => R };

type RtlTransform<L, R> = [R] extends [L]
  ? { rtl?: (right: R) => L }
  : { rtl: (right: R) => L };

/**
 * Conversion functions used when the two refs hold different value types.
 *
 * - `ltr` maps a left value to a right value (required for `ltr`/`both` when `L` is not assignable to `R`).
 * - `rtl` maps a right value to a left value (required for `rtl`/`both` when `R` is not assignable to `L`).
 */
export type SyncRefTransform<L, R, D extends SyncRefDirection = 'both'>
  = [D] extends ['ltr']
    ? LtrTransform<L, R> & { rtl?: (right: R) => L }
    : [D] extends ['rtl']
        ? RtlTransform<L, R> & { ltr?: (left: L) => R }
        : LtrTransform<L, R> & RtlTransform<L, R>;

type RequiresTransform<L, R, D extends SyncRefDirection>
  = [D] extends ['ltr']
    ? ([L] extends [R] ? false : true)
    : [D] extends ['rtl']
        ? ([R] extends [L] ? false : true)
        : Equal<L, R> extends true ? false : true;

export interface SyncRefBaseOptions<D extends SyncRefDirection = 'both'> extends ConfigurableFlush {
  /**
   * Watch the refs deeply.
   *
   * @default false
   */
  deep?: boolean;
  /**
   * Sync the values immediately on setup (in the chosen direction).
   *
   * @default true
   */
  immediate?: boolean;
  /**
   * Direction of synchronization.
   *
   * - `both` keeps both refs in sync.
   * - `ltr` only propagates `left` -> `right`.
   * - `rtl` only propagates `right` -> `left`.
   *
   * @default 'both'
   */
  direction?: D;
}

export type SyncRefOptions<L, R, D extends SyncRefDirection = 'both'>
  = SyncRefBaseOptions<D> & (
    RequiresTransform<L, R, D> extends true
      ? {
          /**
           * Conversion functions to apply because the refs hold incompatible value types
           * for the active {@link SyncRefBaseOptions.direction}.
           */
          transform: SyncRefTransform<L, R, D>;
        }
      : {
          /**
           * Optional conversion functions to map values between the two refs.
           */
          transform?: SyncRefTransform<L, R, D>;
        }
  );

export interface SyncRefReturn {
  /**
   * Stop all underlying watchers. Synchronization cannot be resumed afterwards.
   */
  stop: WatchStopHandle;
}

const identity = <T>(value: T): T => value;
type IgnoredUpdater = (updater: () => void) => void;
const runDirect: IgnoredUpdater = updater => updater();

/**
 * @name syncRef
 * @category Reactivity
 * @description Keeps two refs in sync (two-way by default, or one-way via `direction`), with type-safe value transforms.
 *
 * @param {Ref<L>} left The left ref to synchronize
 * @param {Ref<R>} right The right ref to synchronize
 * @param {SyncRefOptions<L, R, D>} [options={}] `direction`, `transform`, `immediate`, `flush`, and `deep`
 * @returns {SyncRefReturn} `{ stop }` to tear down the synchronization
 *
 * @example
 * const left = ref('hello');
 * const right = ref('hello');
 * syncRef(left, right);
 *
 * left.value = 'world'; // right.value === 'world'
 * right.value = 'foo';  // left.value === 'foo'
 *
 * @example
 * // One-way with a transform (left number -> right string)
 * const count = ref(0);
 * const text = ref('0');
 * syncRef(count, text, {
 *   direction: 'ltr',
 *   transform: { ltr: value => String(value) },
 * });
 *
 * @since 0.0.14
 */
export function syncRef<L, R = L, D extends SyncRefDirection = 'both'>(
  left: Ref<L>,
  right: Ref<R>,
  ...args: Equal<L, R> extends true
    ? [options?: SyncRefOptions<L, R, D>]
    : [options: SyncRefOptions<L, R, D>]
): SyncRefReturn {
  const options = (args[0] ?? {}) as SyncRefBaseOptions<SyncRefDirection> & {
    transform?: { ltr?: (left: L) => R; rtl?: (right: R) => L };
  };
  const {
    flush = 'sync',
    deep = false,
    immediate = true,
    direction = 'both',
    transform = {},
  } = options;

  // Identity is the safe fallback when both refs share the same value type.
  const transformLTR = (transform.ltr ?? identity) as (left: L) => R;
  const transformRTL = (transform.rtl ?? identity) as (right: R) => L;

  const syncLTR = direction === 'both' || direction === 'ltr';
  const syncRTL = direction === 'both' || direction === 'rtl';

  // Each callback wraps its cross-write in the OPPOSITE watcher's
  // `ignoreUpdates` so a programmatic write never re-triggers the watcher that
  // observes the written ref — preventing feedback loops without pausing every
  // watcher on every change. The handles are bound after both watchers exist,
  // so callbacks read them through these late-bound slots.
  let ignoreLeftWrites: IgnoredUpdater = runDirect;
  let ignoreRightWrites: IgnoredUpdater = runDirect;

  const watchers: WatchStopHandle[] = [];

  if (syncLTR) {
    const { stop, ignoreUpdates } = watchIgnorable(
      left,
      (newValue) => {
        // Writing `right`; suppress the rtl watcher.
        ignoreRightWrites(() => {
          right.value = transformLTR(newValue as L);
        });
      },
      { flush, deep, immediate },
    );

    // Writes to `left` (done by the rtl watcher) must be ignored here.
    ignoreLeftWrites = ignoreUpdates;
    watchers.push(stop);
  }

  if (syncRTL) {
    // The ltr watcher already performed the initial sync, so a `both` setup
    // must not immediately back-sync (it would clobber `left` from `right`).
    const rtlImmediate = direction === 'rtl' ? immediate : false;

    const { stop, ignoreUpdates } = watchIgnorable(
      right,
      (newValue) => {
        // Writing `left`; suppress the ltr watcher.
        ignoreLeftWrites(() => {
          left.value = transformRTL(newValue as R);
        });
      },
      { flush, deep, immediate: rtlImmediate },
    );

    // Writes to `right` (done by the ltr watcher) must be ignored here.
    ignoreRightWrites = ignoreUpdates;
    watchers.push(stop);
  }

  const stop = (): void => {
    for (const stopWatcher of watchers) stopWatcher();
  };

  return { stop };
}
