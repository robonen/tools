import { beforeEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { useLocalStorage } from '.';

describe(useLocalStorage, () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('binds useStorage to window.localStorage and forwards options', async () => {
    const state = useLocalStorage<string | null>('ls-key', 'hello');
    expect(state.value).toBe('hello');
    expect(localStorage.getItem('ls-key')).toBe('hello');

    state.value = 'world';
    await nextTick();
    expect(localStorage.getItem('ls-key')).toBe('world');

    state.value = null;
    await nextTick();
    expect(localStorage.getItem('ls-key')).toBeNull();

    const lazy = useLocalStorage('ls-lazy', 'default', { writeDefaults: false });
    expect(lazy.value).toBe('default');
    expect(localStorage.getItem('ls-lazy')).toBeNull();
  });
});
