import { test } from 'vitest';
import { escapeRegExp } from '.';

const PLAIN = ['decimal', 'thousands', 'currency', 'percent'];
const SPECIAL = ['1.5', '$1,000', '(a)', 'x*y'];
const PATTERN = /[.*+?^${}()|[\]\\]/g;
let sink = 0;

// A local binding: an imported one goes through a module-runner getter per call.
const escapeRegExpFn = escapeRegExp;

test('escapeRegExp', async ({ bench }) => {
  await bench.compare(
    bench('escapeRegExp, nothing to escape', () => {
      for (const text of PLAIN)
        sink += escapeRegExpFn(text).length;
    }),
    bench('replaceAll copy, nothing to escape', () => {
      for (const text of PLAIN)
        sink += text.replaceAll(PATTERN, '\\$&').length;
    }),
    bench('escapeRegExp, special characters', () => {
      for (const text of SPECIAL)
        sink += escapeRegExpFn(text).length;
    }),
    bench('replaceAll copy, special characters', () => {
      for (const text of SPECIAL)
        sink += text.replaceAll(PATTERN, '\\$&').length;
    }),
  );
});
