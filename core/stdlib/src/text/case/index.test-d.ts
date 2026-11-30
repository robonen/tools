import { describe, expectTypeOf, it } from 'vitest';
import { camelCase, capitalize, words } from '.';

describe('case types', () => {
  it('capitalize a literal type', () => {
    expectTypeOf(capitalize('strict')).toEqualTypeOf<'Strict'>();
    expectTypeOf(capitalize('lax' as string)).toEqualTypeOf<Capitalize<string>>();
  });

  it('return strings', () => {
    expectTypeOf(camelCase('a-b')).toEqualTypeOf<string>();
    expectTypeOf(words('a b')).toEqualTypeOf<string[]>();
  });
});
