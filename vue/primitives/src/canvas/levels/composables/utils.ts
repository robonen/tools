import { clamp } from '@robonen/stdlib';
import { toLUT } from '../../../internal/spline';

/** The five handles a levels adjustment exposes. */
export type LevelsHandleKind = 'black' | 'gamma' | 'white' | 'outputBlack' | 'outputWhite';

/**
 * A complete levels adjustment.
 */
export interface LevelsValue {
  black: number;
  gamma: number;
  white: number;
  outputBlack: number;
  outputWhite: number;
}

export const LEVELS_INPUT_MIN = 0;
export const LEVELS_INPUT_MAX = 255;
export const LEVELS_GAMMA_MIN = 0.1;
export const LEVELS_GAMMA_MAX = 9.99;

export const LEVELS_DEFAULT_VALUE: LevelsValue = Object.freeze({
  black: 0,
  gamma: 1,
  white: 255,
  outputBlack: 0,
  outputWhite: 255,
});

/** Round to `decimals` places, killing float drift, then clamp to `[lo, hi]`. */
export function roundClamp(value: number, lo: number, hi: number, decimals = 0): number {
  const rounded = decimals > 0
    ? Number((Math.round(value / 10 ** -decimals) / 10 ** decimals).toFixed(decimals))
    : Math.round(value);
  return clamp(rounded, lo, hi);
}

/** Whether `kind` is one of the two `0..255` output handles. */
export function isOutputHandle(kind: LevelsHandleKind): boolean {
  return kind === 'outputBlack' || kind === 'outputWhite';
}

/** Effective input level (`0..255`) the gamma midpoint maps to (`black + 0.5**gamma * span`). */
export function gammaMidtoneLevel(value: Pick<LevelsValue, 'black' | 'gamma' | 'white'>): number {
  const span = value.white - value.black;
  if (span <= 0)
    return value.black;
  const t = 0.5 ** value.gamma;
  return Math.round(value.black + t * span);
}

/** Apply a levels adjustment to a single `0..255` input sample. */
export function applyLevels(input: number, value: LevelsValue): number {
  const { black, gamma, white, outputBlack, outputWhite } = value;
  const span = white - black;
  if (span <= 0)
    return input < black ? outputBlack : outputWhite;
  let t = (input - black) / span;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const corrected = gamma === 1 ? t : t ** (1 / gamma);
  return outputBlack + corrected * (outputWhite - outputBlack);
}

/** Build a `size`-length lookup table (`default 256`) across `0..255`. */
export function buildOutputCurve(value: LevelsValue, size = 256): number[] {
  return toLUT(
    input => applyLevels(input, value),
    size,
    LEVELS_INPUT_MIN,
    LEVELS_INPUT_MAX,
  );
}

/** Neighbour-clamp a candidate value for `kind` against the rest of `value`. */
export function clampHandle(
  kind: LevelsHandleKind,
  candidate: number,
  value: LevelsValue,
  minGap: number,
): number {
  switch (kind) {
    case 'black':
      return clamp(candidate, LEVELS_INPUT_MIN, value.white - minGap);
    case 'white':
      return clamp(candidate, value.black + minGap, LEVELS_INPUT_MAX);
    case 'gamma':
      return clamp(candidate, LEVELS_GAMMA_MIN, LEVELS_GAMMA_MAX);
    case 'outputBlack':
      return clamp(candidate, LEVELS_INPUT_MIN, value.outputWhite);
    case 'outputWhite':
      return clamp(candidate, value.outputBlack, LEVELS_INPUT_MAX);
  }
}

/** Per-kind inclusive bounds reported as `aria-valuemin` / `aria-valuemax`. */
export function handleBounds(kind: LevelsHandleKind, value: LevelsValue, minGap: number): { min: number; max: number } {
  switch (kind) {
    case 'black':
      return { min: LEVELS_INPUT_MIN, max: value.white - minGap };
    case 'white':
      return { min: value.black + minGap, max: LEVELS_INPUT_MAX };
    case 'gamma':
      return { min: LEVELS_GAMMA_MIN, max: LEVELS_GAMMA_MAX };
    case 'outputBlack':
      return { min: LEVELS_INPUT_MIN, max: value.outputWhite };
    case 'outputWhite':
      return { min: value.outputBlack, max: LEVELS_INPUT_MAX };
  }
}

/** Read the current numeric value for `kind` out of a `LevelsValue`. */
export function handleValue(kind: LevelsHandleKind, value: LevelsValue): number {
  return value[kind];
}

export const LEVELS_HANDLE_LABELS: Record<LevelsHandleKind, string> = {
  black: 'Black point',
  gamma: 'Gamma',
  white: 'White point',
  outputBlack: 'Output black',
  outputWhite: 'Output white',
};

/** Derive auto black/white points from a luminance `histogram` by clipping tail fractions. */
export function computeAutoLevels(
  histogram: number[] | undefined,
  clipFraction = 0.001,
): Pick<LevelsValue, 'black' | 'white'> {
  if (!histogram || histogram.length === 0)
    return { black: LEVELS_DEFAULT_VALUE.black, white: LEVELS_DEFAULT_VALUE.white };

  let total = 0;
  for (let i = 0; i < histogram.length; i++)
    total += histogram[i]!;
  if (total <= 0)
    return { black: LEVELS_DEFAULT_VALUE.black, white: LEVELS_DEFAULT_VALUE.white };

  const lastBin = histogram.length - 1;
  const clipCount = total * clipFraction;
  const toLevel = (bin: number): number => Math.round((bin / lastBin) * LEVELS_INPUT_MAX);

  let acc = 0;
  let blackBin = 0;
  for (let i = 0; i <= lastBin; i++) {
    acc += histogram[i]!;
    if (acc > clipCount) {
      blackBin = i;
      break;
    }
  }

  acc = 0;
  let whiteBin = lastBin;
  for (let i = lastBin; i >= 0; i--) {
    acc += histogram[i]!;
    if (acc > clipCount) {
      whiteBin = i;
      break;
    }
  }

  let black = toLevel(blackBin);
  let white = toLevel(whiteBin);
  if (white <= black) {
    black = LEVELS_DEFAULT_VALUE.black;
    white = LEVELS_DEFAULT_VALUE.white;
  }
  return { black, white };
}
