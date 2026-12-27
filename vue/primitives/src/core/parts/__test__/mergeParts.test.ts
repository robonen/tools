import { describe, expect, it, vi } from 'vitest';
import { mergeOntoElement } from '../mergeOntoElement';
import { mergeParts } from '../mergeParts';

const click = () => new Event('click', { cancelable: true });

describe(mergeParts, () => {
  it('chains handlers in order and stops after preventDefault', () => {
    const calls: string[] = [];
    const merged = mergeParts(
      {
        onClick: (e: Event) => {
          calls.push('a');
          e.preventDefault();
        },
      },
      { onClick: () => calls.push('b') },
    );
    (merged.onClick as (e: Event) => void)(click());
    expect(calls).toEqual(['a']);

    const calls2: string[] = [];
    const merged2 = mergeParts({ onClick: () => calls2.push('a') }, { onClick: () => calls2.push('b') });
    (merged2.onClick as (e: Event) => void)(click());
    expect(calls2).toEqual(['a', 'b']);
  });

  it('gives id and data-state to the first part, keeping namespaced state', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const merged = mergeParts(
      { id: 'toggle', 'data-state': 'on' },
      { id: 'tip', 'data-state': 'closed', 'data-tooltip-state': 'closed' },
    );
    expect(merged).toMatchObject({ id: 'toggle', 'data-state': 'on', 'data-tooltip-state': 'closed' });
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('unions id-reference lists without duplicates', () => {
    const merged = mergeParts({ 'aria-describedby': 'a b' }, { 'aria-describedby': 'b c' });
    expect(merged['aria-describedby']).toBe('a b c');
  });

  it('combines class and style, calls every ref', () => {
    const refs: string[] = [];
    const merged = mergeParts(
      { class: 'x', style: { color: 'red' }, ref: () => refs.push('a') },
      { class: 'y', style: { top: 0 }, ref: () => refs.push('b') },
    );
    expect(merged.class).toEqual(['x', 'y']);
    expect(merged.style).toEqual([{ color: 'red' }, { top: 0 }]);
    merged.ref!(null);
    expect(refs).toEqual(['a', 'b']);
  });

  it('lets the last part win other keys, skips undefined and missing parts', () => {
    expect(mergeParts({ tabindex: 0, 'aria-label': 'a' }, null, { tabindex: -1, 'aria-label': undefined }))
      .toEqual({ tabindex: -1, 'aria-label': 'a' });
  });

  it('keeps an identical handler once', () => {
    const fn = vi.fn();
    const merged = mergeParts({ onClick: fn }, { onClick: fn });
    (merged.onClick as (e: Event) => void)(click());
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe(mergeOntoElement, () => {
  it('lets the element win attributes and drops the part ref', () => {
    expect(mergeOntoElement({ role: 'switch', 'data-state': 'checked', ref: () => {} }, { 'data-state': 'custom', class: 'mine' }))
      .toEqual({ role: 'switch', 'data-state': 'custom', class: 'mine' });
  });

  it('runs the element handler first, the part handler unless prevented', () => {
    const calls: string[] = [];
    const own = (e: Event) => {
      calls.push('own');
      e.preventDefault();
    };
    const out = mergeOntoElement({ onClick: () => calls.push('part') }, { onClick: own });
    (out.onClick as (e: Event) => void)(click());
    expect(calls).toEqual(['own']);
  });

  it('keeps a handler bound through v-bind="props" once', () => {
    const fn = vi.fn();
    const out = mergeOntoElement({ onClick: fn, role: 'switch' }, { onClick: fn, role: 'switch' });
    (out.onClick as (e: Event) => void)(click());
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('takes the array of v-bind="props" with its own @click: own first, the part once', () => {
    const calls: string[] = [];
    const part = () => calls.push('part');
    const out = mergeOntoElement({ onClick: part }, { onClick: [part, () => calls.push('own')] });
    (out.onClick as (e: Event) => void)(click());
    expect(calls).toEqual(['own', 'part']);
  });

  it('combines class and style', () => {
    expect(mergeOntoElement({ class: 'a' }, { class: 'b' }).class).toBe('a b');
    expect(mergeOntoElement({ style: { top: '1px' } }, { style: 'color: red' }).style).toEqual({ top: '1px', color: 'red' });
  });

  it('keeps the part value when the element passes undefined', () => {
    expect(mergeOntoElement({ type: 'button' }, { type: undefined }).type).toBe('button');
  });
});
