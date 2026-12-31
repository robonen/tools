import type { PartBindings, PartRef } from './types';
import { weakMemoizePair } from '@robonen/stdlib';
import { combineRefs } from '@robonen/vue';

export type Handler = (event: Event) => void;

export function isHandler(key: string): boolean {
  if (key.length <= 2)
    return false;
  if (key.charCodeAt(0) !== 111 || key.charCodeAt(1) !== 110)
    return false;
  const c = key.charCodeAt(2);
  return c >= 65 && c <= 90;
}

const IDREF_LISTS = new Set(['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-details', 'aria-flowto']);
// The first part owns these; later values are dropped.
const OWNED = new Set(['id', 'data-state']);

export const chain = weakMemoizePair<Handler, Handler, Handler>(
  (first, second) => (event) => {
    first(event);

    if (!event.defaultPrevented)
      second(event);
  },
);

function unionTokens(a: unknown, b: unknown): string {
  const s1 = String(a).trim();
  const s2 = String(b).trim();
  if (!s1)
    return s2;
  if (!s2 || s1 === s2)
    return s1;
  const tokens = new Set<string>();
  for (const t of s1.split(/\s+/)) {
    if (t)
      tokens.add(t);
  }
  for (const t of s2.split(/\s+/)) {
    if (t)
      tokens.add(t);
  }
  let out = '';
  for (const t of tokens)
    out = out ? `${out} ${t}` : t;
  return out;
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
      else if (isHandler(key)) {
        out[key] = chain(previous as Handler, value as Handler);
      }
      else if (key === 'ref') {
        out.ref = combineRefs(previous as PartRef, value as PartRef);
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
