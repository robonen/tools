import type { Point } from '@robonen/stdlib';

/** The amplitude range the supplied `peaks` are normalized to. */
export type WaveformPeaksRange = '0..1' | '-1..1';

/** Render strategy for the waveform body. */
export type WaveformMode = 'bars' | 'path';

/** Writing direction for the waveform body. */
export type WaveformDirection = 'ltr' | 'rtl';

/** Formats a time (seconds) into a human string for `aria-valuetext`. */
export type WaveformTimeFormatter = (seconds: number) => string;

/** Which edge of a region a `WaveformRegionHandle` trims. */
export type WaveformRegionEdge = 'start' | 'end';

/** Time↔pixel projection exposed to descendants. */
export interface WaveformProjection {
  scale: (seconds: number) => number;
  invert: (px: number) => number;
}

/** A single audio region (selection) owned by the root. */
export interface WaveformRegionData {
  id: string;
  start: number;
  end: number;
  label?: string;
  color?: string;
}

/** Geometry of one rendered bar. */
export interface WaveformBar {
  x: number;
  width: number;
  height: number;
}

export function countBars(width: number, barWidth: number, barGap: number): number {
  if (width <= 0)
    return 0;
  const w = barWidth > 0 ? barWidth : 1;
  const gap = barGap > 0 ? barGap : 0;
  const pitch = w + gap;
  if (pitch <= 0)
    return 0;
  const n = Math.floor((width + gap) / pitch);
  return n > 0 ? n : 0;
}

function magnitudeAt(peaks: ArrayLike<number>, i: number, signed: boolean): number {
  const v = peaks[i] ?? 0;
  const m = signed ? (v < 0 ? -v : v) : v;
  if (m <= 0)
    return 0;
  return m > 1 ? 1 : m;
}

export function resamplePeaks(
  peaks: ArrayLike<number>,
  bucketCount: number,
  signed: boolean,
  sampleStart = 0,
  sampleEnd = peaks.length,
): number[] {
  const len = peaks.length;
  if (len === 0 || bucketCount <= 0)
    return [];

  const lo = sampleStart < 0 ? 0 : sampleStart > len ? len : sampleStart;
  const hi = sampleEnd < lo ? lo : sampleEnd > len ? len : sampleEnd;
  const span = hi - lo;
  if (span <= 0) {
    const flat: number[] = [];
    for (let b = 0; b < bucketCount; b++)
      flat.push(0);
    return flat;
  }

  const out: number[] = [];
  const slice = span / bucketCount;
  for (let b = 0; b < bucketCount; b++) {
    let from = Math.floor(lo + b * slice);
    let to = Math.floor(lo + (b + 1) * slice);
    if (to <= from)
      to = from + 1;
    if (from < lo)
      from = lo;
    if (to > hi)
      to = hi;
    let peak = 0;
    for (let i = from; i < to; i++) {
      const m = magnitudeAt(peaks, i, signed);
      if (m > peak)
        peak = m;
    }
    out.push(peak);
  }
  return out;
}

export function buildBars(
  peaks: ArrayLike<number>,
  width: number,
  barWidth: number,
  barGap: number,
  signed: boolean,
  sampleStart = 0,
  sampleEnd = peaks.length,
): WaveformBar[] {
  const count = countBars(width, barWidth, barGap);
  if (count === 0)
    return [];
  const w = barWidth > 0 ? barWidth : 1;
  const gap = barGap > 0 ? barGap : 0;
  const pitch = w + gap;
  const used = count * pitch - gap;
  const leftPad = (width - used) / 2;
  const heights = resamplePeaks(peaks, count, signed, sampleStart, sampleEnd);
  const bars: WaveformBar[] = [];
  for (let i = 0; i < count; i++)
    bars.push({ x: leftPad + i * pitch, width: w, height: heights[i] ?? 0 });
  return bars;
}

export function buildPathPoints(
  peaks: ArrayLike<number>,
  width: number,
  height: number,
  samples: number,
  signed: boolean,
  sampleStart = 0,
  sampleEnd = peaks.length,
): Point[] {
  if (width <= 0 || height <= 0 || samples <= 0)
    return [];
  const mags = resamplePeaks(peaks, samples, signed, sampleStart, sampleEnd);
  const mid = height / 2;
  const points: Point[] = [];
  const step = samples > 1 ? width / (samples - 1) : 0;
  for (let i = 0; i < samples; i++) {
    const m = mags[i] ?? 0;
    points.push({ x: i * step, y: mid - m * mid });
  }
  return points;
}
