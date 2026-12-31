import { beforeEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { useSessionStorage } from '.';

describe(useSessionStorage, () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('binds useStorage to window.sessionStorage and forwards options', async () => {
    const state = useSessionStorage<string | null>('ss-key', 'hello');
    expect(state.value).toBe('hello');
    expect(sessionStorage.getItem('ss-key')).toBe('hello');

    state.value = 'world';
    await nextTick();
    expect(sessionStorage.getItem('ss-key')).toBe('world');

    state.value = null;
    await nextTick();
    expect(sessionStorage.getItem('ss-key')).toBeNull();

    const lazy = useSessionStorage('ss-lazy', 'default', { writeDefaults: false });
    expect(lazy.value).toBe('default');
    expect(sessionStorage.getItem('ss-lazy')).toBeNull();
  });
});
