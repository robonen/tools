import type { ShallowRef } from 'vue';
import type { Part, PartBindings, PartRef } from './types';
import { shallowEqualRecord } from '@robonen/stdlib';
import { combineRefs } from '@robonen/vue';
import { computed, shallowRef } from 'vue';

function sameStructured(a: unknown, b: unknown): boolean {
  if (Object.is(a, b))
    return true;
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null)
    return false;
  if (Array.isArray(a))
    return Array.isArray(b) && a.length === b.length && a.every((v, i) => sameStructured(v, b[i]));
  return !Array.isArray(b) && shallowEqualRecord(a as Record<string, unknown>, b as Record<string, unknown>);
}

function sameBindings(prev: PartBindings, next: PartBindings): boolean {
  if (prev === next)
    return true;
  const prevKeys = Object.keys(prev);
  let allSame = prevKeys.length === Object.keys(next).length;

  for (let i = 0; i < prevKeys.length; i++) {
    const k = prevKeys[i]!;
    if (!(k in next)) {
      allSame = false;
      continue;
    }
    const pv = prev[k];
    const nv = next[k];
    if (Object.is(pv, nv))
      continue;
    if ((k === 'style' || k === 'class') && sameStructured(pv, nv)) {
      next[k] = pv;
      continue;
    }
    allSame = false;
  }

  return allSame;
}

/**
 * The element a part is bound to, kept in a `shallowRef` (never a deep ref),
 * plus a setter with a stable identity, so binding it as `:ref` never
 * re-binds. Accepts a component instance too and takes its `$el`.
 */
export function useElement<El extends Element = HTMLElement>(): { el: ShallowRef<El | null>; setRef: PartRef } {
  // Annotated: with a generic `El`, `shallowRef<El | null>` would pick the overload for refs.
  const el = shallowRef(null) as ShallowRef<El | null>;

  const setRef: PartRef = (value) => {
    const node = value !== null && typeof value === 'object' && '$el' in value
      ? (value as { $el: unknown }).$el
      : value;

    el.value = node instanceof Element ? node as El : null;
  };

  return { el, setRef };
}

/**
 * Creates a part: its bindings are computed from `build` and rebuilt only when
 * something `build` reads changes. `setRef` is attached as the part's `ref`.
 *
 * Stabilizes bindings via `computed((prev) => ...)` shallow equality (with
 * structural reuse for `style`/`class`) so equal rebuilds return `prev`,
 * preventing downstream VDOM renders and Vapor `setDynamicProps` effects.
 */
export function definePart(build: () => PartBindings, setRef?: PartRef): Part {
  return computed<PartBindings>((prev) => {
    const next = build();
    if (setRef) {
      const existing = next.ref as PartRef | undefined;
      next.ref = existing ? combineRefs(existing, setRef) : setRef;
    }
    return prev && sameBindings(prev, next) ? prev : next;
  });
}
