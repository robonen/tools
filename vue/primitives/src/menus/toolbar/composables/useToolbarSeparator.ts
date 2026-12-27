import type { MaybeRefOrGetter } from 'vue';
import type { ToolbarOrientation, UseToolbarReturn } from './useToolbar';
import { computed, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export interface UseToolbarSeparatorOptions {
  /** The toolbar this separator divides (`useToolbar`). */
  toolbar: UseToolbarReturn;
  /** Explicit orientation; defaults to the inverse of the toolbar's orientation. */
  orientation?: MaybeRefOrGetter<ToolbarOrientation | undefined>;
  /** Hide from assistive technology (`role="none"`). @default false */
  decorative?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * A divider between groups of controls in a `useToolbar`: automatically
 * inverts the toolbar's orientation when `orientation` is omitted (a
 * horizontal toolbar gets a vertical separator), and drops out of the
 * accessibility tree when `decorative` is true.
 */
export function useToolbarSeparator(options: UseToolbarSeparatorOptions) {
  const { toolbar } = options;
  const element = useElement<HTMLElement>();

  const orientation = computed<ToolbarOrientation>(() => {
    const explicit = toValue(options.orientation);
    if (explicit)
      return explicit;
    return toolbar.orientation.value === 'horizontal' ? 'vertical' : 'horizontal';
  });

  const decorative = computed(() => toValue(options.decorative) === true);

  const separator = definePart(() => {
    const isDecorative = decorative.value;
    const axis = orientation.value;

    return {
      role: isDecorative ? 'none' : 'separator',
      'aria-orientation': isDecorative ? undefined : axis,
      'data-orientation': axis,
    };
  }, element.setRef);

  return {
    orientation,
    decorative,
    element: element.el,
    parts: { separator },
  };
}

export type UseToolbarSeparatorReturn = ReturnType<typeof useToolbarSeparator>;
