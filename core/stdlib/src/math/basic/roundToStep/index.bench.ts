import { test } from 'vitest';
import { decimalPlaces } from '../decimalPlaces';
import { roundToStep } from '.';

const VALUES = Array.from({ length: 1000 }, (_, i) => Math.abs(Math.sin(i)) * 100);
const STEP = 0.1;
const DECIMALS = decimalPlaces(STEP);
let sink = 0;

// A local binding: an imported one goes through a module-runner getter per call.
const roundToStepFn = roundToStep;

// The copy primitives carried before: `toFixed` allocates a string per call.
function toFixedCopy(value: number, step: number, min: number, decimals: number): number {
  const nearest = Math.round((value - min) / step) * step + min;
  return decimals > 0 ? Number(nearest.toFixed(decimals)) : nearest;
}

test('roundToStep 0.1', async ({ bench }) => {
  await bench.compare(
    bench('roundToStep, decimals precomputed', () => {
      for (const value of VALUES)
        sink += roundToStepFn(value, STEP, 0, DECIMALS);
    }),
    bench('roundToStep, decimals derived', () => {
      for (const value of VALUES)
        sink += roundToStepFn(value, STEP);
    }),
    bench('toFixed copy', () => {
      for (const value of VALUES)
        sink += toFixedCopy(value, STEP, 0, DECIMALS);
    }),
  );
});
