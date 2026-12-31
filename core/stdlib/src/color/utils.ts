import type { HSVA, RGB } from './types';
import { clamp } from '../math/basic/clamp';
import { hsvToRgb } from './convert';

/**
 * @name clampChannel
 * @category Color
 * @description Clamps `value` into the inclusive `[0, max]` channel range.
 * @since 0.0.13
 */
export function clampChannel(value: number, max: number): number {
  return clamp(value, 0, max);
}

function linearize(channel: number): number {
  return channel <= 0.03928
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

/**
 * @name relativeLuminance
 * @category Color
 * @description Computes the WCAG relative luminance (`0–1`) of an {@link RGB} color.
 * @since 0.0.13
 */
export function relativeLuminance(rgb: RGB): number {
  const r = linearize(rgb.r / 255);
  const g = linearize(rgb.g / 255);
  const b = linearize(rgb.b / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * @name contrastRatio
 * @category Color
 * @description Computes the WCAG contrast ratio (`1–21`) between two {@link RGB} colors.
 * @since 0.0.13
 */
export function contrastRatio(a: RGB, b: RGB): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * @name isLight
 * @category Color
 * @description Whether `rgb` is light enough that a dark contrasting foreground reads best.
 * @since 0.0.13
 */
export function isLight(rgb: RGB): boolean {
  return relativeLuminance(rgb) > 0.179;
}

/**
 * @name hsvaToCss
 * @category Color
 * @description Formats an {@link HSVA} color as a CSS `rgba(r, g, b, a)` string.
 * @since 0.0.13
 */
export function hsvaToCss(hsva: HSVA): string {
  const { r, g, b } = hsvToRgb(hsva);
  return `rgba(${r}, ${g}, ${b}, ${hsva.a})`;
}
