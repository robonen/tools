import { computed, effectScope, shallowRef, toValue, watch } from 'vue';
import type { ComputedRef, EffectScope, MaybeRefOrGetter, Ref, ShallowRef } from 'vue';
import { insert as insertAt, move as moveItem, remove as removeAt, swap as swapItems } from '@robonen/stdlib';
import { tryOnScopeDispose } from '@/composables/lifecycle/tryOnScopeDispose';
import { injectFormContext } from '../useForm/context';
import type {
  FieldArrayEntry,
  UseFieldArrayOptions,
  UseFieldArrayReturn,
} from '../useForm';

/**
 * @name useFieldArray
 * @category Forms
 * @description Manage a dynamic array field within a {@link useForm}. Exposes a
 * reactive `fields` list with **stable keys** (preserved across reorders, so
 * `v-for :key` keeps DOM/state intact) plus immutable `push`/`prepend`/`insert`/
 * `remove`/`move`/`swap`/`replace`/`update` operations that also re-key the
 * matching errors and touched state.
 *
 * @param {MaybeRefOrGetter<string>} path The dotted path of the array field
 * @param {UseFieldArrayOptions} [options={}] Optionally an explicit `form`
 * @returns {UseFieldArrayReturn} The reactive entries and mutation helpers
 *
 * @example
 * const form = useForm({ initialValues: { users: [{ name: '' }] } });
 * const { fields, push, remove } = useFieldArray('users');
 * // <div v-for="(field, i) in fields" :key="field.key">
 * //   <input v-model="field.value.name"> <button @click="remove(i)">x</button>
 * // </div>
 * // <button @click="push({ name: '' })">add</button>
 *
 * @since 0.0.14
 */
export function useFieldArray<T = unknown>(
  path: MaybeRefOrGetter<string>,
  options: UseFieldArrayOptions = {},
): UseFieldArrayReturn<T> {
  const form = options.form ?? injectFormContext();

  if (!form)
    throw new Error('[useFieldArray] must be used within a useForm() provider or given an explicit `form`.');

  const resolvePath = (): string => toValue(path);

  function currentArray(): T[] {
    return (form!.getFieldValue(resolvePath() as never) as T[] | undefined) ?? [];
  }

  // Stable keys parallel to the values array — one per item, preserved on reorder.
  let keyCounter = 0;
  const keys = shallowRef<number[]>(currentArray().map(() => keyCounter++));

  // Cached per-key value refs in isolated scopes so mutating the array never leaks
  // orphaned `computed()` instances into the enclosing component's effect scope.
  interface CachedEntry {
    index: ShallowRef<number>;
    value: Ref<T>;
    scope: EffectScope;
  }
  const entryCache = new Map<number, CachedEntry>();

  function syncEntryIndices(keyList: readonly number[]): void {
    for (let index = 0; index < keyList.length; index++) {
      const cached = entryCache.get(keyList[index]!);
      if (cached && cached.index.value !== index)
        cached.index.value = index;
    }
  }

  function getEntryValueRef(key: number, index: number): Ref<T> {
    const cached = entryCache.get(key);
    if (cached)
      return cached.value;

    const indexRef = shallowRef(index);
    const scope = effectScope(true);
    const valueRef = scope.run(() => computed<T>({
      get: () => (form!.getFieldValue(`${resolvePath()}.${indexRef.value}` as never) as T),
      set: value => form!.setFieldValue(`${resolvePath()}.${indexRef.value}` as never, value as never, { shouldValidate: false }),
    })) as unknown as Ref<T>;
    entryCache.set(key, { index: indexRef, value: valueRef, scope });
    return valueRef;
  }

  function pruneCache(activeKeys: readonly number[]): void {
    if (entryCache.size <= activeKeys.length)
      return;
    const active = new Set(activeKeys);
    for (const [key, entry] of entryCache) {
      if (!active.has(key)) {
        entry.scope.stop();
        entryCache.delete(key);
      }
    }
  }

  tryOnScopeDispose(() => {
    for (const entry of entryCache.values())
      entry.scope.stop();
    entryCache.clear();
  });

  // Reconcile keys if the array length changes from outside our own ops.
  watch(() => currentArray().length, (length) => {
    const current = keys.value;
    if (length > current.length) {
      const next = current.slice();
      while (next.length < length)
        next.push(keyCounter++);
      keys.value = next;
      syncEntryIndices(next);
    }
    else if (length < current.length) {
      const next = current.slice(0, length);
      keys.value = next;
      syncEntryIndices(next);
      pruneCache(next);
    }
  });

  const fields = computed<Array<FieldArrayEntry<T>>>((prev) => {
    const length = currentArray().length;
    const keyList = keys.value;
    if (length === 0)
      return prev && prev.length === 0 ? prev : [];

    let prevByKey: Map<number, FieldArrayEntry<T>> | undefined;
    if (prev && prev.length > 0) {
      prevByKey = new Map();
      for (let i = 0; i < prev.length; i++) {
        const entry = prev[i]!;
        prevByKey.set(entry.key, entry);
      }
    }

    const result: Array<FieldArrayEntry<T>> = [];
    let allSame = prev !== undefined && prev.length === length;

    for (let index = 0; index < length; index++) {
      const key = keyList[index] ?? index;
      const value = getEntryValueRef(key, index);
      const isFirst = index === 0;
      const isLast = index === length - 1;
      const existing = prevByKey?.get(key);
      if (
        existing
        && existing.value === value
        && existing.isFirst === isFirst
        && existing.isLast === isLast
      ) {
        result.push(existing);
        if (allSame && prev![index] !== existing)
          allSame = false;
      }
      else {
        allSame = false;
        result.push({ key, value, isFirst, isLast });
      }
    }

    return allSame ? prev! : result;
  });

  function writeArray(nextValues: T[], nextKeys?: number[]): void {
    form!.setFieldValue(resolvePath() as never, nextValues as never, { shouldValidate: false });
    if (nextKeys !== undefined) {
      syncEntryIndices(nextKeys);
      keys.value = nextKeys;
      pruneCache(nextKeys);
    }
  }

  function push(value: T): void {
    writeArray([...currentArray(), value], [...keys.value, keyCounter++]);
  }

  function prepend(value: T): void {
    writeArray([value, ...currentArray()], [keyCounter++, ...keys.value]);
    form!._remapFieldPaths(resolvePath(), index => index + 1);
  }

  function insert(index: number, value: T): void {
    writeArray(insertAt(currentArray(), index, value), insertAt(keys.value, index, keyCounter++));
    form!._remapFieldPaths(resolvePath(), current => (current >= index ? current + 1 : current));
  }

  function remove(index: number): void {
    writeArray(removeAt(currentArray(), index), removeAt(keys.value, index));
    form!._remapFieldPaths(resolvePath(), current =>
      current === index ? null : current > index ? current - 1 : current);
  }

  function move(from: number, to: number): void {
    const arr = currentArray();
    const len = arr.length;
    if (from === to || from < 0 || to < 0 || from >= len || to >= len)
      return;
    writeArray(moveItem(arr, from, to), moveItem(keys.value, from, to));
    form!._remapFieldPaths(resolvePath(), (current) => {
      if (current === from)
        return to;
      if (from < to && current > from && current <= to)
        return current - 1;
      if (to < from && current >= to && current < from)
        return current + 1;
      return current;
    });
  }

  function swap(indexA: number, indexB: number): void {
    writeArray(swapItems(currentArray(), indexA, indexB), swapItems(keys.value, indexA, indexB));
    form!._remapFieldPaths(resolvePath(), current =>
      current === indexA ? indexB : current === indexB ? indexA : current);
  }

  function replace(values: T[]): void {
    writeArray([...values], values.map(() => keyCounter++));
  }

  function update(index: number, value: T): void {
    const next = currentArray().slice();
    if (index < 0 || index >= next.length)
      return;
    next[index] = value;
    writeArray(next);
  }

  return {
    fields: fields as ComputedRef<Array<FieldArrayEntry<T>>>,
    push,
    prepend,
    insert,
    remove,
    move,
    swap,
    replace,
    update,
  };
}
