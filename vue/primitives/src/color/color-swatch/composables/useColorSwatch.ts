import type { HSVA } from '@robonen/stdlib';
import type { MaybeRefOrGetter } from 'vue';
import { formatHsva, hsvaToCss, isLight, parseColor } from '@robonen/stdlib';
import { computed, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';
import { COLOR_CHECKERBOARD } from '../../../internal/color';

export interface UseColorSwatchOptions {
  /** CSS color string (`#hex`, `rgb(...)`, `hsl(...)`) or `HSVA` object. */
  value: MaybeRefOrGetter<string | HSVA>;
  /** Accessible color name overriding the formatted color string. */
  label?: MaybeRefOrGetter<string | undefined>;
}

export function useColorSwatch(options: UseColorSwatchOptions) {
  const element = useElement<HTMLElement>();

  const hsva = computed<HSVA | null>(() => {
    const raw = toValue(options.value);
    if (typeof raw === 'string')
      return parseColor(raw);
    return raw;
  });

  const cssColor = computed<string>(() => {
    const c = hsva.value;
    if (c)
      return hsvaToCss(c);
    const raw = toValue(options.value);
    return typeof raw === 'string' ? raw : 'transparent';
  });

  const hex = computed<string>(() => (hsva.value ? formatHsva(hsva.value, 'hex') : cssColor.value));
  const light = computed<boolean>(() => (hsva.value ? isLight(hsva.value) : true));
  const hasAlpha = computed<boolean>(() => (hsva.value ? hsva.value.a < 1 : false));

  const swatch = definePart(() => ({
    role: 'img' as const,
    'aria-label': toValue(options.label) || hex.value || 'No color',
    'data-color-swatch': '',
    'data-color': hex.value,
    'data-light': light.value ? '' : undefined,
    'data-dark': light.value ? undefined : '',
    'data-alpha': hasAlpha.value ? '' : undefined,
    style: {
      background: hasAlpha.value
        ? `linear-gradient(${cssColor.value}, ${cssColor.value}), ${COLOR_CHECKERBOARD}`
        : cssColor.value,
    },
  }), element.setRef);

  return {
    hsva,
    cssColor,
    hex,
    light,
    hasAlpha,
    element: element.el,
    parts: { swatch },
  };
}

export type UseColorSwatchReturn = ReturnType<typeof useColorSwatch>;
