import { describe, expectTypeOf, it } from 'vitest';
import { get } from '.';
import type { Get } from '.';

describe('get', () => {
  describe('runtime return type', () => {
    it('infer a nested object value', () => {
      expectTypeOf(get({ user: { name: 'John' } }, 'user.name')).toEqualTypeOf<string | undefined>();
    });

    it('infer a value behind an array index', () => {
      expectTypeOf(get({ items: [{ id: 1 }] }, 'items.0.id')).toEqualTypeOf<number | undefined>();
    });

    it('infer an array element', () => {
      expectTypeOf(get({ items: [{ id: 1 }] }, 'items.0')).toEqualTypeOf<{ id: number } | undefined>();
    });

    it('infer the element type of a root array', () => {
      expectTypeOf(get(['a', 'b', 'c'], '0')).toEqualTypeOf<string | undefined>();
    });

    it('narrow to undefined when descending into a primitive', () => {
      expectTypeOf(get({ a: 1 }, 'a.b.c')).toEqualTypeOf<undefined>();
    });

    it('accept interfaces, class instances, primitives and unknown', () => {
      interface User { name: string }
      class Point {
        x = 1;
      }

      expectTypeOf(get({ name: 'a' } as User, 'name')).toEqualTypeOf<string | undefined>();
      expectTypeOf(get(new Point(), 'x')).toEqualTypeOf<number | undefined>();
      expectTypeOf(get('abc', 'length')).toEqualTypeOf<number | undefined>();
      expectTypeOf(get(null as unknown, 'a.b')).toEqualTypeOf<unknown>();
    });

    it('narrow to undefined for a missing key', () => {
      expectTypeOf(get({ user: { name: 'John' } }, 'user.age')).toEqualTypeOf<undefined>();
    });
  });

  describe('Get', () => {
    it('resolve a simple object path', () => {
      expectTypeOf<Get<{ user: { name: string } }, 'user.name'>>().toEqualTypeOf<string>();
    });

    it('resolve a path through an array index (general arrays widen with undefined)', () => {
      expectTypeOf<Get<{ list: number[] }, 'list.0'>>().toEqualTypeOf<number | undefined>();
    });

    it('resolve an exact element type from a tuple', () => {
      expectTypeOf<Get<{ pair: [string, number] }, 'pair.1'>>().toEqualTypeOf<number>();
    });

    it('resolve a deeply nested path', () => {
      expectTypeOf<Get<{ a: { b: { c: boolean } } }, 'a.b.c'>>().toEqualTypeOf<boolean>();
    });

    it('resolve to never for a missing key', () => {
      expectTypeOf<Get<{ a: number }, 'b'>>().toEqualTypeOf<never>();
    });

    it('resolve paths on interfaces and class instances', () => {
      interface User { name: string; address: { city: string } }
      class Point {
        x = 1;
        nested = { y: 'y' as const };
      }

      expectTypeOf<Get<User, 'name'>>().toEqualTypeOf<string>();
      expectTypeOf<Get<User, 'address.city'>>().toEqualTypeOf<string>();
      expectTypeOf<Get<Point, 'nested.y'>>().toEqualTypeOf<'y'>();
    });

    it('resolve members of primitives and built-ins', () => {
      expectTypeOf<Get<{ s: string }, 's.length'>>().toEqualTypeOf<number>();
      expectTypeOf<Get<{ m: Map<string, number> }, 'm.size'>>().toEqualTypeOf<number>();
      expectTypeOf<Get<{ list: string[] }, 'list.length'>>().toEqualTypeOf<number>();
    });

    it('carry undefined from an optional or nullable step', () => {
      expectTypeOf<Get<{ a?: { b: 1 } }, 'a.b'>>().toEqualTypeOf<1 | undefined>();
      expectTypeOf<Get<{ a: { b: 1 } | null }, 'a.b'>>().toEqualTypeOf<1 | undefined>();
    });

    it('resolve readonly arrays, tuples and numeric index signatures', () => {
      expectTypeOf<Get<{ tags: readonly string[] }, 'tags.0'>>().toEqualTypeOf<string | undefined>();
      expectTypeOf<Get<{ pair: readonly [1, 'x'] }, 'pair.1'>>().toEqualTypeOf<'x'>();
      expectTypeOf<Get<{ pair: [1, 'x'] }, 'pair.5'>>().toEqualTypeOf<undefined>();
      expectTypeOf<Get<Record<number, { v: boolean }>, '3.v'>>().toEqualTypeOf<boolean>();
    });

    it('resolve a wide numeric segment to the array element', () => {
      expectTypeOf<Get<{ items: Array<{ id: number }> }, `items.${number}.id`>>().toEqualTypeOf<number | undefined>();
    });

    it('resolve to unknown for a wide path or source', () => {
      expectTypeOf<Get<{ a: { b: 1 } }, string>>().toEqualTypeOf<unknown>();
      expectTypeOf<Get<{ a: { b: 1 } }, `a.${string}`>>().toEqualTypeOf<unknown>();
      expectTypeOf<Get<unknown, 'a'>>().toEqualTypeOf<unknown>();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expectTypeOf<Get<any, 'a.b'>>().toEqualTypeOf<unknown>();
    });

    it('resolve a string path to unknown on a generic source', () => {
      function read<T extends object>(source: T, path: string) {
        return get(source, path);
      }

      expectTypeOf(read({ a: 1 }, 'a')).toEqualTypeOf<unknown>();
    });

    it('distribute over a union source', () => {
      expectTypeOf<Get<{ a: 1 } | { a: 2 }, 'a'>>().toEqualTypeOf<1 | 2>();
    });
  });
});
