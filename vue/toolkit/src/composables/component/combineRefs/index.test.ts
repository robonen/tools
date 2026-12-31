import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { combineRefs } from '.';

describe(combineRefs, () => {
  it('returns undefined when all inputs are nullish', () => {
    expect(combineRefs(undefined, undefined)).toBeUndefined();
    expect(combineRefs(null, undefined, null)).toBeUndefined();
  });

  it('returns the single callback unchanged when the other is nullish or identical', () => {
    const fn = vi.fn();
    expect(combineRefs(fn, undefined)).toBe(fn);
    expect(combineRefs(undefined, fn)).toBe(fn);
    expect(combineRefs(fn, fn)).toBe(fn);
  });

  it('invokes both callbacks in order and caches the combined function by identity', () => {
    const order: string[] = [];
    const a = (el: unknown) => order.push(`a:${String(el)}`);
    const b = (el: unknown) => order.push(`b:${String(el)}`);

    const merged1 = combineRefs(a, b);
    const merged2 = combineRefs(a, b);

    expect(merged1).toBeDefined();
    expect(merged1).toBe(merged2);

    merged1!('div');
    merged1!(null);
    expect(order).toEqual(['a:div', 'b:div', 'a:null', 'b:null']);
  });

  it('supports three or more callbacks with stable caching', () => {
    const a = vi.fn();
    const b = vi.fn();
    const c = vi.fn();

    const merged1 = combineRefs(a, b, c);
    const merged2 = combineRefs(a, b, c);

    expect(merged1).toBe(merged2);
    merged1!('node');
    expect(a).toHaveBeenCalledWith('node');
    expect(b).toHaveBeenCalledWith('node');
    expect(c).toHaveBeenCalledWith('node');
  });

  it('combines Vue Ref objects and callback refs with stable identity', () => {
    const elRef = ref<string | null>(null);
    const spy = vi.fn();

    const merged1 = combineRefs<string | null>(elRef, spy);
    const merged2 = combineRefs<string | null>(elRef, spy);

    expect(merged1).toBe(merged2);

    merged1!('button');
    expect(elRef.value).toBe('button');
    expect(spy).toHaveBeenCalledWith('button');

    merged1!(null);
    expect(elRef.value).toBeNull();
    expect(spy).toHaveBeenLastCalledWith(null);
  });
});
