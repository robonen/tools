import { computed, isReadonly, isRef, shallowRef, toValue, watch } from 'vue';
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue';

/**
 * Who started a change: the person using the page, an AI agent driving it, or
 * code calling the API directly.
 */
export type ChangeSource = 'user' | 'agent' | 'api';

/**
 * Details passed with a change: why it happened, who started it, and a way to
 * cancel it before it is applied.
 */
export interface ChangeDetails<Reason extends string = string> {
  /** Why the value changes, like `'press'` or `'keyboard'`; `'api'` when not given. */
  readonly reason: Reason | 'api';
  /** Who started the change. */
  readonly source: ChangeSource;
  /** The DOM event behind the change, if any. */
  readonly event?: Event;
  /** Whether a listener called `cancel()`. */
  readonly isCanceled: boolean;
  /** Stops the change from being applied. Only effective in `onBeforeChange`. */
  cancel: () => void;
}

/**
 * What a caller passes to describe a change.
 */
export interface ChangeInit<Reason extends string = string> {
  reason?: Reason;
  source?: ChangeSource;
  event?: Event;
}

/**
 * Creates the details for one change.
 *
 * @param {ChangeInit<Reason>} [init] Reason, source and event of the change
 * @returns {ChangeDetails<Reason>} Details with `reason: 'api'` and `source: 'api'` by default
 *
 * @since 0.2.4
 */
export function createChangeDetails<Reason extends string = string>(init: ChangeInit<Reason> = {}): ChangeDetails<Reason> {
  let canceled = false;

  return {
    reason: init.reason ?? 'api',
    source: init.source ?? 'api',
    event: init.event,
    get isCanceled() {
      return canceled;
    },
    cancel() {
      canceled = true;
    },
  };
}

export interface UseControllableOptions<Value, Reason extends string = string> {
  /**
   * The controlled value. `undefined` (or a getter/ref resolving to it) leaves
   * the value uncontrolled. A writable ref is written back on every change.
   */
  value?: MaybeRefOrGetter<Value | undefined>;
  /** The value used while uncontrolled. */
  defaultValue: Value;
  /**
   * Whether two values are the same, so setting one is a no-op.
   *
   * @default Object.is
   */
  equals?: (a: Value, b: Value) => boolean;
  /** Called before a change is applied; `details.cancel()` vetoes it. */
  onBeforeChange?: (value: Value, details: ChangeDetails<Reason>) => void;
  /** Called after a change is applied, for example to emit `update:modelValue`. */
  onChange?: (value: Value, details: ChangeDetails<Reason>) => void;
}

export interface UseControllableReturn<Value, Reason extends string = string> {
  /** The current value. Read-only: change it with `set`. */
  value: Readonly<Ref<Value>>;
  /** Whether the value is controlled from outside. */
  isControlled: ComputedRef<boolean>;
  /**
   * Changes the value. Returns `false` when the value is the same or a
   * listener canceled the change.
   */
  set: (value: Value, init?: ChangeInit<Reason>) => boolean;
}

/**
 * @name useControllable
 * @category State
 * @description A value that is either controlled from outside or keeps its own
 * state, as form controls and disclosure widgets need. The local copy is the
 * synchronous source of truth, so several changes in a row without a tick never
 * read a stale controlled value. While controlled, a change the owner does not
 * accept is rolled back on the next microtask. Every change carries
 * `ChangeDetails` and can be canceled in `onBeforeChange`.
 *
 * @param {UseControllableOptions<Value, Reason>} options The controlled value, default, equality and change hooks
 * @returns {UseControllableReturn<Value, Reason>} The value, whether it is controlled, and a setter
 *
 * @example
 * // Uncontrolled, with a default
 * const { value, set } = useControllable({ defaultValue: false });
 *
 * @example
 * // Controlled by a prop, emitting changes
 * const { value, set } = useControllable({
 *   value: () => props.modelValue,
 *   defaultValue: false,
 *   onChange: v => emit('update:modelValue', v),
 * });
 *
 * @example
 * // Two-way bound to a writable ref
 * const open = ref(false);
 * const { set } = useControllable({ value: open, defaultValue: false });
 * set(true); // open.value === true
 *
 * @since 0.2.4
 */
export function useControllable<Value, Reason extends string = string>(
  options: UseControllableOptions<Value, Reason>,
): UseControllableReturn<Value, Reason> {
  const {
    value: source,
    defaultValue,
    equals = Object.is,
    onBeforeChange,
    onChange,
  } = options;

  const writable = isRef(source) && !isReadonly(source) ? source as Ref<Value | undefined> : undefined;
  const external = () => toValue(source);
  const initial = external();
  const local = shallowRef<Value>(initial === undefined ? defaultValue : initial);
  const isControlled = computed(() => external() !== undefined);

  watch(external, (next) => {
    if (next !== undefined && !equals(next, local.value))
      local.value = next;
  }, { flush: 'sync' });

  let rollbackQueued = false;

  const rollback = () => {
    rollbackQueued = false;
    const owned = external();

    if (owned !== undefined && !equals(owned, local.value))
      local.value = owned;
  };

  const set = (next: Value, init?: ChangeInit<Reason>): boolean => {
    if (equals(next, local.value))
      return false;

    const details = createChangeDetails<Reason>(init);
    onBeforeChange?.(next, details);

    if (details.isCanceled)
      return false;

    local.value = next;

    if (writable)
      writable.value = next;

    onChange?.(next, details);

    if (!writable && external() !== undefined && !rollbackQueued) {
      rollbackQueued = true;
      queueMicrotask(rollback);
    }

    return true;
  };

  return {
    // A computed, not `readonly(local)`: that one is deep and would hand out
    // object values wrapped in readonly proxies, breaking identity checks.
    value: computed(() => local.value) as Readonly<Ref<Value>>,
    isControlled,
    set,
  };
}
