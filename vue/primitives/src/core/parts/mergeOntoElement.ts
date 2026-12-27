import type { PartBindings } from './types';
import { normalizeClass, normalizeStyle } from 'vue';

type Handler = (event: Event) => void;

function isHandlerKey(key: string): boolean {
  return key.length > 2 && key.charCodeAt(0) === 111 /* o */ && key.charCodeAt(1) === 110 /* n */
    && key.charCodeAt(2) >= 65 && key.charCodeAt(2) <= 90; // A-Z
}

// The element's handler first; the part's only if the event was not prevented.
function chain(first: Handler, second: Handler): Handler {
  return (event) => {
    first(event);

    if (!event.defaultPrevented)
      second(event);
  };
}

// `v-bind="props" @click="…"` reaches here as one array: the part's handler and the element's.
// The part's copy is dropped (it is chained below), the rest run in order.
function ownHandler(value: unknown, fromPart: unknown): Handler {
  if (!Array.isArray(value))
    return value as Handler;

  const handlers = (value as Handler[]).filter(handler => handler !== fromPart);

  return handlers.length === 1
    ? handlers[0]!
    : (event) => {
        for (const handler of handlers)
          handler(event);
      };
}

/**
 * Merges a part onto an element the user rendered (`as="template"`): the
 * element's own attributes win, `class` and `style` are combined, the element's
 * handler runs first and the part's only if the event was not prevented.
 * A value identical to the part's (the same handler from `v-bind="props"`) is
 * kept once, so binding the slot `props` as well never doubles anything.
 */
export function mergeOntoElement(part: PartBindings, own: Record<string, unknown> | null | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};

  for (const key in part) {
    if (key !== 'ref')
      out[key] = part[key];
  }

  if (!own)
    return out;

  for (const key in own) {
    const value = own[key];
    const fromPart = out[key];

    if (fromPart === undefined || fromPart === value || value === undefined)
      out[key] = value === undefined ? fromPart : value;
    else if (isHandlerKey(key))
      out[key] = chain(ownHandler(value, fromPart), fromPart as Handler);
    // Normalized here: these props go onto a cloned vnode without Vue normalizing them again.
    else if (key === 'class')
      out[key] = normalizeClass([fromPart, value]);
    else if (key === 'style')
      out[key] = normalizeStyle([fromPart, value]);
    else
      out[key] = value;
  }

  return out;
}
