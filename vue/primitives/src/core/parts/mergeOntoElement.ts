import type { PartBindings } from './types';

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
      out[key] = chain(value as Handler, fromPart as Handler);
    else if (key === 'class' || key === 'style')
      out[key] = [fromPart, value];
    else
      out[key] = value;
  }

  return out;
}
