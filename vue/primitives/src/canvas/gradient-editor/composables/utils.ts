import type { RGB } from '../../../internal/color';
import { clamp } from '@robonen/stdlib';
import { hsvToRgb, parseColor } from '../../../internal/color';

export type GradientEditorDirection = 'ltr' | 'rtl';

/** Whether the gradient is rendered linearly (with an `angle`) or radially. */
export type GradientType = 'linear' | 'radial';

/**
 * A single color stop on the gradient bar (`position` in `[0, 1]`).
 */
export interface GradientStop {
  /** Stable identity (v-for key, roving-focus handle, selection target). */
  id: string;
  /** Position along the bar as a fraction in `[0, 1]`. */
  position: number;
  /** Any CSS color string. */
  color: string;
}

/** Patch applied to a stop by `updateStop`. */
export interface GradientStopPatch {
  /** New position (fraction `[0, 1]`). */
  position?: number;
  /** New CSS color string. */
  color?: string;
}

/**
 * Formatter turning a stop's `color` + `position` into a human-friendly string
 * for `aria-valuetext` (WCAG 1.4.1 — always pair color with position).
 */
export type GradientEditorValueText = (color: string, position: number) => string;

/** A stop paired with its index in the sorted list. */
export interface GradientStopEntry {
  stop: GradientStop;
  index: number;
}

function compareIndexed(a: { stop: GradientStop; index: number }, b: { stop: GradientStop; index: number }): number {
  if (a.stop.position !== b.stop.position)
    return a.stop.position - b.stop.position;
  return a.index - b.index;
}

/**
 * Return a new array of `stops` sorted ascending by `position` with stable
 * tie-breaking by source index. Never mutates input.
 */
export function sortStops(stops: readonly GradientStop[]): GradientStop[] {
  const indexed = stops.map((stop, index) => ({ stop, index }));
  indexed.sort(compareIndexed);
  return indexed.map(e => e.stop);
}

function positionToPercent(position: number): string {
  const pct = clamp(position, 0, 1) * 100;
  const rounded = Math.round(pct * 1000) / 1000;
  return `${rounded}%`;
}

/**
 * Build a CSS `linear-gradient(...)` / `radial-gradient(...)` string from
 * already-sorted `stops`.
 */
export function buildCssGradient(stops: readonly GradientStop[], type: GradientType, angle: number): string {
  if (stops.length === 0)
    return '';
  let body = '';
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i]!;
    if (i > 0)
      body += ', ';
    body += `${s.color} ${positionToPercent(s.position)}`;
  }
  if (type === 'radial')
    return `radial-gradient(circle, ${body})`;
  return `linear-gradient(${angle}deg, ${body})`;
}

function toRgb(color: string): (RGB & { a: number }) | null {
  const hsva = parseColor(color);
  if (!hsva)
    return null;
  const rgb = hsvToRgb(hsva);
  return { r: rgb.r, g: rgb.g, b: rgb.b, a: hsva.a };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Interpolate a color at fractional `position` (`0..1`) between neighbouring
 * stops `before` / `after` in sRGB space (`rgba(...)`).
 */
export function interpolateColorAt(
  position: number,
  before: GradientStop | null,
  after: GradientStop | null,
  fallback: string,
): string {
  const lo = before ? toRgb(before.color) : null;
  const hi = after ? toRgb(after.color) : null;

  if (lo && hi) {
    const span = after!.position - before!.position;
    const t = span <= 0 ? 0.5 : clamp((position - before!.position) / span, 0, 1);
    const r = Math.round(lerp(lo.r, hi.r, t));
    const g = Math.round(lerp(lo.g, hi.g, t));
    const b = Math.round(lerp(lo.b, hi.b, t));
    const a = lerp(lo.a, hi.a, t);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  if (lo)
    return before!.color;
  if (hi)
    return after!.color;
  return fallback;
}

/**
 * Find the immediate lower/upper neighbours by position in `sorted`.
 */
export function neighboursAt(
  sorted: readonly GradientStop[],
  position: number,
): { before: GradientStop | null; after: GradientStop | null } {
  let before: GradientStop | null = null;
  let after: GradientStop | null = null;
  for (let i = 0; i < sorted.length; i++) {
    const s = sorted[i]!;
    if (s.position <= position) {
      before = s;
    }
    else {
      after = s;
      break;
    }
  }
  return { before, after };
}

/**
 * Default accessible value text for a stop: `<color> at <pct>%`.
 */
export function defaultStopValueText(color: string, position: number): string {
  const pct = Math.round(clamp(position, 0, 1) * 100);
  return `${color} at ${pct}%`;
}
