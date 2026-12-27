import type { MaybeRefOrGetter } from 'vue';
import { computed, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export type DataOrientation = 'horizontal' | 'vertical';
export type SeparatorOrientation = DataOrientation;

export interface UseSeparatorOptions {
  /**
   * Layout direction of the separator. Any runtime value other than `'vertical'`
   * normalizes to `'horizontal'`.
   *
   * @default 'horizontal'
   */
  orientation?: MaybeRefOrGetter<SeparatorOrientation | undefined>;
  /**
   * When `true`, marks the divider purely decorative (`role="none"` with no
   * `aria-orientation`). Otherwise renders `role="separator"`.
   *
   * @default false
   */
  decorative?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Semantic or decorative divider (`role="separator"` or `role="none"`):
 * normalizes unexpected runtime `orientation` values to `'horizontal'` and only
 * emits `aria-orientation="vertical"` on non-decorative vertical separators.
 */
export function useSeparator(options: UseSeparatorOptions = {}) {
  const element = useElement<HTMLElement>();

  const orientation = computed<SeparatorOrientation>(() =>
    toValue(options.orientation) === 'vertical' ? 'vertical' : 'horizontal');

  const decorative = computed<boolean>(() => {
    const raw = toValue(options.decorative);
    return raw === true || (raw as unknown) === '';
  });

  const root = definePart(() => {
    const orient = orientation.value;
    const isDeco = decorative.value;

    return {
      role: isDeco ? ('none' as const) : ('separator' as const),
      'aria-orientation': !isDeco && orient === 'vertical' ? ('vertical' as const) : undefined,
      'data-orientation': orient,
      'data-primitives-separator': '',
    };
  }, element.setRef);

  return {
    orientation,
    decorative,
    element: element.el,
    parts: {
      root,
    },
  };
}

export type UseSeparatorReturn = ReturnType<typeof useSeparator>;
