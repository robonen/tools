import type { PartBindings, PartRef } from './types';

type Handler = (event: Event) => void;

const IDREF_LISTS = new Set(['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-details', 'aria-flowto']);
// The first part owns these; later values are dropped.
const OWNED = new Set(['id', 'data-state']);

function isHandlerKey(key: string): boolean {
  return key.length > 2 && key.charCodeAt(0) === 111 /* o */ && key.charCodeAt(1) === 110 /* n */
    && key.charCodeAt(2) >= 65 && key.charCodeAt(2) <= 90; // A-Z
}

function chain(first: Handler, second: Handler): Handler {
  return (event) => {
    first(event);

    if (!event.defaultPrevented)
      second(event);
  };
}

function unionTokens(a: unknown, b: unknown): string {
  const tokens = new Set(`${a as string} ${b as string}`.split(/\s+/).filter(Boolean));
  return [...tokens].join(' ');
}

/**
 * Merges the bindings of several parts that land on one element, like a toggle
 * that is also a tooltip trigger.
 *
 * - `on*` handlers run in argument order; once one calls `preventDefault()`, the rest are skipped.
 * - `class` and `style` are combined.
 * - id-reference lists (`aria-labelledby`, `aria-describedby`, …) are unioned.
 * - `id` and `data-state` belong to the first part that sets them. Secondary
 *   behaviors publish their own state as `data-<behavior>-state`, so nothing is lost.
 * - every `ref` is called.
 * - any other key: the last part wins.
 */
export function mergeParts(...parts: Array<PartBindings | null | undefined>): PartBindings {
  const out: PartBindings = {};

  for (const part of parts) {
    if (!part)
      continue;

    for (const key in part) {
      const value = part[key];

      if (value === undefined)
        continue;

      const previous = out[key];

      if (previous === undefined || previous === value) {
        out[key] = value;
      }
      else if (isHandlerKey(key)) {
        out[key] = chain(previous as Handler, value as Handler);
      }
      else if (key === 'ref') {
        const a = previous as PartRef;
        const b = value as PartRef;
        out.ref = (el) => {
          a(el);
          b(el);
        };
      }
      else if (key === 'class' || key === 'style') {
        out[key] = [previous, value];
      }
      else if (IDREF_LISTS.has(key)) {
        out[key] = unionTokens(previous, value);
      }
      else if (OWNED.has(key)) {
        if (__DEV__)
          console.warn(`[primitives] mergeParts: "${key}" is owned by the first part; dropped ${JSON.stringify(value)}.`);
      }
      else {
        out[key] = value;
      }
    }
  }

  return out;
}
