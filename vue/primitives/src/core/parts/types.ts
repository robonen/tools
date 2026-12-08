import type { ComputedRef } from 'vue';

/** Sets the element a part is bound to; `null` when it unmounts. */
export type PartRef = (el: unknown) => void;

/**
 * What a part puts on its element: attributes (`role`, `aria-*`, `data-*`,
 * `id`, `tabindex`, …), `on*` handlers, and `ref`. Bind with
 * `v-bind="part" :ref="part.ref"`: Vapor ignores `ref` inside a `v-bind`
 * object, so it is bound on its own.
 */
export type PartBindings = Record<string, unknown> & { ref?: PartRef };

/** A part as a composable returns it: bindings rebuilt only when their inputs change. */
export type Part = Readonly<ComputedRef<PartBindings>>;
