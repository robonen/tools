import type { ShallowRef } from 'vue';
import type { Part, PartBindings, PartRef } from './types';
import { computed, shallowRef } from 'vue';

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
 */
export function definePart(build: () => PartBindings, setRef?: PartRef): Part {
  return computed(() => {
    const bindings = build();

    if (setRef)
      bindings.ref = setRef;

    return bindings;
  });
}
