import type { MaybeRefOrGetter } from 'vue';
import { computed, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export interface UseAspectRatioOptions {
  /**
   * Desired width-to-height ratio (e.g. `16 / 9`, `1`, `4 / 3`).
   * Non-finite or non-positive values fall back to `1`.
   *
   * @default 1
   */
  ratio?: MaybeRefOrGetter<number | undefined>;
}

const INNER_STYLE = {
  position: 'absolute' as const,
  inset: 0,
};

/**
 * Reserves responsive layout space with a fixed width-to-height `ratio`:
 * `parts.wrapper` holds the `padding-bottom: ${aspect}%` box while
 * `parts.content` stretches absolutely across it (`inset: 0`).
 *
 * @example
 * const { ratio, aspect, parts: { wrapper, content } } = useAspectRatio({ ratio: 16 / 9 });
 */
export function useAspectRatio(options: UseAspectRatioOptions = {}) {
  const wrapperElement = useElement<HTMLElement>();
  const element = useElement<HTMLElement>();

  const ratio = computed<number>(() => {
    const raw = toValue(options.ratio);
    return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? raw : 1;
  });

  const aspect = computed<number>(() => (1 / ratio.value) * 100);

  const wrapper = definePart(() => ({
    'data-aspect-ratio-wrapper': '',
    style: {
      position: 'relative' as const,
      width: '100%',
      paddingBottom: `${aspect.value}%`,
    },
  }), wrapperElement.setRef);

  const content = definePart(() => ({
    'data-aspect-ratio': 'true',
    style: INNER_STYLE,
  }), element.setRef);

  return {
    ratio,
    aspect,
    element: element.el,
    wrapperElement: wrapperElement.el,
    parts: {
      wrapper,
      content,
    },
  };
}

export type UseAspectRatioReturn = ReturnType<typeof useAspectRatio>;
