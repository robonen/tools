import type { HSVA } from '@robonen/stdlib';
import { formatHsva, parseColor } from '@robonen/stdlib';

export {
  clampChannel,
  contrastRatio,
  formatHsva,
  hexToRgba,
  hslToHsv,
  hslToRgb,
  hsvToHsl,
  hsvToRgb,
  hsvaToCss,
  isLight,
  parseColor,
  relativeLuminance,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
} from '@robonen/stdlib';
export type { HSL, HSLA, HSV, HSVA, RGB, RGBA } from '@robonen/stdlib';

export const DEFAULT_PICKER_HSVA: Readonly<HSVA> = Object.freeze({ h: 217, s: 0.76, v: 0.96, a: 1 });

export const COLOR_CHECKERBOARD = 'repeating-conic-gradient(#d4d4d8 0% 25%, #ffffff 0% 50%) 50% / 10px 10px';

export function toHsva(input: string | HSVA | undefined, fallback: Readonly<HSVA> = DEFAULT_PICKER_HSVA): HSVA {
  if (!input)
    return { h: fallback.h, s: fallback.s, v: fallback.v, a: fallback.a };
  if (typeof input === 'string') {
    const parsed = parseColor(input);
    return parsed ?? { h: fallback.h, s: fallback.s, v: fallback.v, a: fallback.a };
  }
  return { h: input.h, s: input.s, v: input.v, a: input.a };
}

export function normalizeColorHex(value: string): string {
  const parsed = parseColor(value);
  return parsed ? formatHsva(parsed, 'hex') : value.trim().toLowerCase();
}
