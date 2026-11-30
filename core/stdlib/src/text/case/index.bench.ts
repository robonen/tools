import { test } from 'vitest';
import { camelCase, kebabCase, words } from '.';

const NAMES = ['fooBarBaz', 'XMLHttpRequest', 'background-color', 'some_snake_name', 'Hello World again'];
let sink = 0;

// Local bindings: an imported one goes through a module-runner getter per call.
const camelCaseFn = camelCase;
const kebabCaseFn = kebabCase;
const wordsFn = words;

test('case conversion', async ({ bench }) => {
  await bench.compare(
    bench('words', () => {
      for (const name of NAMES)
        sink += wordsFn(name).length;
    }),
    bench('kebabCase', () => {
      for (const name of NAMES)
        sink += kebabCaseFn(name).length;
    }),
    bench('camelCase', () => {
      for (const name of NAMES)
        sink += camelCaseFn(name).length;
    }),
  );
});
