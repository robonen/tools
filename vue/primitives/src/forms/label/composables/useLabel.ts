import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import { definePart } from '../../../core/parts';

export interface UseLabelOptions {
  /** The id of the control it names (the `for` attribute). Without it, wrap the control. */
  for?: MaybeRefOrGetter<string | undefined>;
}

/**
 * A caption for a form control: bind `root` to a `<label>`. With `for` (or
 * wrapping the control) a click focuses or toggles the control and the text
 * becomes its name. A double click does not select the text, so the label
 * stays clickable.
 *
 * @example
 * const { parts: { root } } = useLabel({ for: 'email' });
 */
export function useLabel(options: UseLabelOptions = {}) {
  const root = definePart(() => ({
    for: toValue(options.for),
    onMousedown: (event: MouseEvent) => {
      // The second click of a double click would select the text.
      if (!event.defaultPrevented && event.detail > 1)
        event.preventDefault();
    },
  }));

  return { parts: { root } };
}

export type UseLabelReturn = ReturnType<typeof useLabel>;
