import { describe, expect, it } from 'vitest';
import {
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
} from './index';

describe('color utilities', () => {
  it('converts across RGB, HSV, HSL and hex', () => {
    expect(hsvToRgb({ h: 0, s: 1, v: 1 })).toEqual({ r: 255, g: 0, b: 0 });
    expect(rgbToHsv({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, s: 1, v: 1 });
    expect(rgbToHsl({ r: 0, g: 255, b: 0 })).toEqual({ h: 120, s: 1, l: 0.5 });
    expect(hslToRgb({ h: 240, s: 1, l: 0.5 })).toEqual({ r: 0, g: 0, b: 255 });
    expect(hsvToHsl({ h: 180, s: 1, v: 1 })).toEqual({ h: 180, s: 1, l: 0.5 });
    expect(hslToHsv({ h: 180, s: 1, l: 0.5 })).toEqual({ h: 180, s: 1, v: 1 });
    expect(rgbToHex({ r: 255, g: 0, b: 128 })).toBe('#ff0080');
    expect(hexToRgba('#f08')).toEqual({ r: 255, g: 0, b: 136, a: 1 });
    expect(hexToRgba('invalid')).toBeNull();
  });

  it('parses and formats CSS color strings', () => {
    const parsed = parseColor('#336699');
    expect(parsed).not.toBeNull();
    expect(formatHsva(parsed!, 'hex')).toBe('#336699');
    expect(formatHsva(parsed!, 'rgb')).toBe('rgb(51, 102, 153)');
    expect(hsvaToCss({ h: 0, s: 1, v: 1, a: 0.5 })).toBe('rgba(255, 0, 0, 0.5)');
    expect(parseColor('not-a-color')).toBeNull();
  });

  it('computes WCAG luminance, contrast ratio and channel clamping', () => {
    expect(clampChannel(300, 255)).toBe(255);
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1);
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21);
    expect(isLight({ r: 255, g: 255, b: 255 })).toBe(true);
    expect(isLight({ r: 0, g: 0, b: 0 })).toBe(false);
  });
});
