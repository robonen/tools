import { describe, expectTypeOf, it } from 'vitest';
import { set } from '.';
import type { SetValue } from '.';

describe('set', () => {
  describe('SetValue', () => {
    it('resolve the type already at the path', () => {
      expectTypeOf<SetValue<{ user: { name: string } }, 'user.name'>>().toEqualTypeOf<string>();
      expectTypeOf<SetValue<{ list: number[] }, 'list.0'>>().toEqualTypeOf<number | undefined>();
    });

    it('resolve to unknown for a new or wide path', () => {
      expectTypeOf<SetValue<{ user: { name: string } }, 'user.age'>>().toEqualTypeOf<unknown>();
      expectTypeOf<SetValue<{ user: { name: string } }, string>>().toEqualTypeOf<unknown>();
    });
  });

  describe('set', () => {
    it('return the target type', () => {
      expectTypeOf(set({ a: 1 }, 'a', 2)).toEqualTypeOf<{ a: number }>();
    });

    it('accept interfaces, class instances and arrays', () => {
      interface User { name: string }
      class Point {
        x = 1;
      }

      expectTypeOf(set({ name: 'a' } as User, 'name', 'b')).toEqualTypeOf<User>();
      expectTypeOf(set(new Point(), 'x', 2)).toEqualTypeOf<Point>();
      expectTypeOf(set([1, 2], '0', 3)).toEqualTypeOf<number[]>();
    });

    it('type-check the value against a known path', () => {
      // @ts-expect-error `name` is a string
      set({ user: { name: 'John' } }, 'user.name', 5);

      // @ts-expect-error `x` is a number
      set({ x: 1 }, 'x', 'one');
    });

    it('accept any value for a new or wide path', () => {
      set({ user: { name: 'John' } }, 'user.age', 30);
      set({} as Record<string, unknown>, 'a.b.c', { d: 1 });
      set({ a: 1 }, 'a.b' as string, 'x');
    });

    it('accept any value for a wide path on a generic target', () => {
      function assign<T extends object>(target: T, path: string, value: unknown): T {
        return set(target, path, value);
      }

      expectTypeOf(assign({ a: 1 }, 'a', 2)).toEqualTypeOf<{ a: number }>();
    });

    it('reject a primitive target', () => {
      // @ts-expect-error a primitive can't be written into
      set('abc', 'length', 1);
    });
  });
});
