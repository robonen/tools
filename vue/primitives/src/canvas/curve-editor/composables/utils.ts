import type { Point } from '@robonen/stdlib';
import { round } from '@robonen/stdlib';
import { catmullRom, evalCubicBezier, linearInterpolate, monotoneCubic } from '../../../internal/spline';

export type CurveEditorDirection = 'ltr' | 'rtl';

/** How the curve is interpolated between anchors. */
export type CurveEditorInterpolation = 'linear' | 'bezier' | 'monotone' | 'catmull-rom';

/** Channel tag for styling (`'value'` or `'r'` / `'g'` / `'b'`). */
export type CurveEditorChannel = 'value' | 'r' | 'g' | 'b';

/** A single control point on the curve. */
export interface CurveEditorAnchor {
  id: string;
  x: number;
  y: number;
  inHandle?: Point;
  outHandle?: Point;
}

/** Which tangent handle of an anchor a `CurveEditorHandle` controls. */
export type CurveEditorHandleSide = 'in' | 'out';

export function sortAnchors(anchors: readonly CurveEditorAnchor[]): CurveEditorAnchor[] {
  return anchors
    .map((a, i) => [a, i] as const)
    .sort((p, q) => (p[0].x - q[0].x) || (p[1] - q[1]))
    .map(p => p[0]);
}

export function anchorsToPoints(anchors: readonly CurveEditorAnchor[]): Point[] {
  const out: Point[] = Array.from({ length: anchors.length });
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i]!;
    out[i] = { x: a.x, y: a.y };
  }
  return out;
}

const RESAMPLE = 256;

function buildCatmullRomEvaluator(points: Point[]): (x: number) => number {
  const samples: Point[] = Array.from({ length: RESAMPLE + 1 });
  for (let i = 0; i <= RESAMPLE; i++)
    samples[i] = catmullRom(points, i / RESAMPLE);
  return (x: number) => linearInterpolate(samples, x);
}

function solveSegmentT(x0: number, x1: number, x2: number, x3: number, target: number, epsilon = 1e-6): number {
  const sampleX = (t: number): number => {
    const u = 1 - t;
    return u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
  };
  const sampleDX = (t: number): number => {
    const u = 1 - t;
    return 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2);
  };

  const span = x3 - x0;
  let t = span === 0 ? 0 : (target - x0) / span;
  t = Math.min(Math.max(t, 0), 1);

  for (let i = 0; i < 8; i++) {
    const fx = sampleX(t) - target;
    if (Math.abs(fx) < epsilon)
      return t;
    const dx = sampleDX(t);
    if (Math.abs(dx) < epsilon)
      break;
    t -= fx / dx;
    t = Math.min(Math.max(t, 0), 1);
  }

  let lo = 0;
  let hi = 1;
  t = Math.min(Math.max(span === 0 ? 0 : (target - x0) / span, 0), 1);
  for (let i = 0; i < 32 && hi - lo > epsilon; i++) {
    const fx = sampleX(t);
    if (Math.abs(fx - target) < epsilon)
      return t;
    if (target > fx)
      lo = t;
    else
      hi = t;
    t = (lo + hi) / 2;
  }
  return t;
}

function buildBezierEvaluator(anchors: readonly CurveEditorAnchor[]): (x: number) => number {
  const n = anchors.length;
  const xs: number[] = Array.from({ length: n });
  for (let i = 0; i < n; i++)
    xs[i] = anchors[i]!.x;

  return (x: number): number => {
    const first = anchors[0]!;
    const last = anchors[n - 1]!;
    if (x <= first.x)
      return first.y;
    if (x >= last.x)
      return last.y;

    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xs[mid]! <= x)
        lo = mid;
      else
        hi = mid;
    }

    const a = anchors[lo]!;
    const b = anchors[lo + 1]!;
    const dx = b.x - a.x;
    if (dx === 0)
      return a.y;

    const c1: Point = a.outHandle
      ? { x: a.x + a.outHandle.x, y: a.y + a.outHandle.y }
      : { x: a.x + dx / 3, y: a.y + (b.y - a.y) / 3 };
    const c2: Point = b.inHandle
      ? { x: b.x + b.inHandle.x, y: b.y + b.inHandle.y }
      : { x: b.x - dx / 3, y: b.y - (b.y - a.y) / 3 };

    const t = solveSegmentT(a.x, c1.x, c2.x, b.x, x);
    return evalCubicBezier(a, c1, c2, b, t).y;
  };
}

export function buildEvaluator(
  anchors: readonly CurveEditorAnchor[],
  interpolation: CurveEditorInterpolation,
): (x: number) => number {
  const n = anchors.length;
  if (n === 0)
    return () => 0;
  if (n === 1) {
    const y = anchors[0]!.y;
    return () => y;
  }

  const points = anchorsToPoints(anchors);

  switch (interpolation) {
    case 'linear':
      return (x: number) => linearInterpolate(points, x);
    case 'monotone':
      return monotoneCubic(points);
    case 'catmull-rom':
      return buildCatmullRomEvaluator(points);
    case 'bezier':
      return buildBezierEvaluator(anchors);
    default:
      return monotoneCubic(points);
  }
}

export function clampAnchorX(
  anchors: readonly CurveEditorAnchor[],
  index: number,
  x: number,
  options: {
    domainMin: number;
    domainMax: number;
    monotonicX: boolean;
    fixedEndpoints: boolean;
    minGap: number;
  },
): number {
  const { domainMin, domainMax, monotonicX, fixedEndpoints, minGap } = options;
  const lo = Math.min(domainMin, domainMax);
  const hi = Math.max(domainMin, domainMax);
  const isFirst = index === 0;
  const isLast = index === anchors.length - 1;

  if (fixedEndpoints && isFirst)
    return lo;
  if (fixedEndpoints && isLast)
    return hi;

  let v = Math.min(Math.max(x, lo), hi);
  if (monotonicX) {
    const prev = anchors[index - 1];
    const next = anchors[index + 1];
    if (prev !== undefined)
      v = Math.max(v, prev.x + minGap);
    if (next !== undefined)
      v = Math.min(v, next.x - minGap);
  }
  return v;
}

export function clampAnchorY(y: number, domainMin: number, domainMax: number): number {
  const lo = Math.min(domainMin, domainMax);
  const hi = Math.max(domainMin, domainMax);
  return Math.min(Math.max(y, lo), hi);
}

export function formatAnchorValueText(x: number, y: number, decimals = 2): string {
  return `input ${round(x, decimals)}, output ${round(y, decimals)}`;
}
