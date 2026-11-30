import { test } from 'vitest';
import { round } from '.';

const VALUES = Array.from({ length: 1000 }, (_, i) => Math.sin(i) * 1000);
let sink = 0;

// A local binding: an imported one goes through a module-runner getter per call.
const roundFn = round;

test('round to 2 decimals', async ({ bench }) => {
  await bench.compare(
    bench('round', () => {
      for (const value of VALUES)
        sink += roundFn(value, 2);
    }),
    bench('Math.round(value * 100) / 100, inexact on halves', () => {
      for (const value of VALUES)
        sink += Math.round(value * 100) / 100;
    }),
    bench('Number(value.toFixed(2))', () => {
      for (const value of VALUES)
        sink += Number(value.toFixed(2));
    }),
    bench('exponent shift on every call', () => {
      for (const value of VALUES)
        sink += Number(`${Math.round(Number(`${value}e2`))}e-2`);
    }),
  );
});
