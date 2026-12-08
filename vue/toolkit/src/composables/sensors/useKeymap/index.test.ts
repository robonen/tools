import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { keyComboOf, normalizeKeyCombo, useKeymap } from '.';

const key = (k: string, init: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key: k, ...init });

describe(normalizeKeyCombo, () => {
  it('orders modifiers and lowercases', () => {
    expect(normalizeKeyCombo('Shift+Ctrl+Z', 'ctrl')).toBe('ctrl+shift+z');
    expect(normalizeKeyCombo('control+shift+z', 'ctrl')).toBe('ctrl+shift+z');
  });

  it('maps Mod and aliases', () => {
    expect(normalizeKeyCombo('Mod+a', 'meta')).toBe('meta+a');
    expect(normalizeKeyCombo('Mod+a', 'ctrl')).toBe('ctrl+a');
    expect(normalizeKeyCombo('Cmd+Esc', 'ctrl')).toBe('meta+escape');
    expect(normalizeKeyCombo('Space', 'ctrl')).toBe('space');
  });

  it('accepts + as a key', () => {
    expect(normalizeKeyCombo('+', 'ctrl')).toBe('+');
    expect(normalizeKeyCombo('Ctrl++', 'ctrl')).toBe('ctrl++');
  });

  it('matches what keyComboOf produces', () => {
    expect(keyComboOf(key(' ', { ctrlKey: true }))).toBe(normalizeKeyCombo('Ctrl+Space', 'ctrl'));
    expect(keyComboOf(key('ArrowDown', { shiftKey: true }))).toBe(normalizeKeyCombo('Shift+ArrowDown', 'ctrl'));
  });
});

describe(useKeymap, () => {
  const defaults = { ArrowDown: 'next', ArrowUp: 'prev', Home: 'first', 'Shift+Tab': 'back', '?': 'help' } as const;

  it('resolves default bindings', () => {
    const { resolve } = useKeymap(defaults);
    expect(resolve(key('ArrowDown'))).toBe('next');
    expect(resolve(key('Tab', { shiftKey: true }))).toBe('back');
    expect(resolve(key('Tab'))).toBeUndefined();
  });

  it('requires modifiers to match exactly', () => {
    const { resolve } = useKeymap(defaults);
    expect(resolve(key('ArrowDown', { shiftKey: true }))).toBeUndefined();
    expect(resolve(key('ArrowDown', { ctrlKey: true }))).toBeUndefined();
  });

  it('ignores Shift for printable characters', () => {
    const { resolve } = useKeymap(defaults);
    expect(resolve(key('?', { shiftKey: true }))).toBe('help');
  });

  it('merges reactive overrides, null removes a binding', () => {
    const overrides = ref<Record<string, 'next' | 'prev' | 'first' | 'back' | 'help' | null>>({ ArrowDown: null, j: 'next' });
    const { resolve } = useKeymap<'next' | 'prev' | 'first' | 'back' | 'help'>(defaults, overrides);
    expect(resolve(key('ArrowDown'))).toBeUndefined();
    expect(resolve(key('j'))).toBe('next');
    overrides.value = {};
    expect(resolve(key('ArrowDown'))).toBe('next');
    expect(resolve(key('j'))).toBeUndefined();
  });

  it('honours the mod option', () => {
    const mac = useKeymap({ 'Mod+a': 'all' }, undefined, { mod: 'meta' });
    const other = useKeymap({ 'Mod+a': 'all' }, undefined, { mod: 'ctrl' });
    expect(mac.resolve(key('a', { metaKey: true }))).toBe('all');
    expect(mac.resolve(key('a', { ctrlKey: true }))).toBeUndefined();
    expect(other.resolve(key('a', { ctrlKey: true }))).toBe('all');
  });

  it('never matches during IME composition', () => {
    const { resolve } = useKeymap(defaults);
    expect(resolve(key('ArrowDown', { isComposing: true }))).toBeUndefined();
  });
});
