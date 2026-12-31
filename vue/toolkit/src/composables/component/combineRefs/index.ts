import type { Ref } from 'vue';
import { isRef } from 'vue';
import { weakMemoizePair } from '@robonen/stdlib';

/** Function template ref callback invoked by Vue on mount (`el`) and unmount (`null`). */
export type TemplateRefCallback<T = unknown> = (el: T) => void;

/** Any template ref target accepted by {@link combineRefs}: a callback ref, a `Ref`, or nullish. */
export type TemplateRefTarget<T = unknown> = TemplateRefCallback<T> | Ref<T> | null | undefined;

type AnyCallback = (el: unknown) => void;

const refSetterCache = new WeakMap<Ref<unknown>, AnyCallback>();
const memoCombineTwo = weakMemoizePair<AnyCallback, AnyCallback, AnyCallback>(
  (a, b) => (el: unknown) => {
    a(el);
    b(el);
  },
);

function toCallback(target: TemplateRefTarget<never> | TemplateRefTarget<unknown>): AnyCallback | undefined {
  if (!target)
    return undefined;
  if (typeof target === 'function')
    return target as AnyCallback;
  if (isRef(target)) {
    let setter = refSetterCache.get(target);
    if (!setter) {
      setter = (el: unknown) => {
        target.value = el;
      };
      refSetterCache.set(target, setter);
    }
    return setter;
  }
  return undefined;
}

function combineTwo(a: AnyCallback | undefined, b: AnyCallback | undefined): AnyCallback | undefined {
  if (!a)
    return b;
  if (!b || a === b)
    return a;

  return memoCombineTwo(a, b);
}

/**
 * @name combineRefs
 * @category Component
 * @description Combines two or more Vue template ref callbacks or `Ref` objects into a single stable callback cached by identity, so Vue never unbinds and rebinds `:ref` on computed updates.
 *
 * @param {TemplateRefTarget<T>} a First template ref callback or `Ref`
 * @param {TemplateRefTarget<T>} b Second template ref callback or `Ref`
 * @param {...TemplateRefTarget<T>} rest Optional additional template ref targets
 * @returns {TemplateRefCallback<T> | undefined} A cached combined callback, or `undefined` if all inputs are nullish
 *
 * @example
 * const el = ref<HTMLElement | null>(null);
 * const merged = combineRefs(el, (node) => console.log(node));
 * // <div :ref="merged" />
 *
 * @since 0.2.4
 */
export function combineRefs<T = unknown>(
  a: TemplateRefTarget<T>,
  b: TemplateRefTarget<T>,
  ...rest: Array<TemplateRefTarget<T>>
): TemplateRefCallback<T> | undefined {
  let acc = combineTwo(toCallback(a), toCallback(b));

  for (let i = 0; i < rest.length; i++)
    acc = combineTwo(acc, toCallback(rest[i]));

  return acc as TemplateRefCallback<T> | undefined;
}
