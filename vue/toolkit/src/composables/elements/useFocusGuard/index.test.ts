import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, nextTick } from 'vue';
import { acquireFocusGuard, useFocusGuard } from '.';

const setupFocusGuard = (namespace?: string) => {
  return mount(
    defineComponent({
      setup() {
        useFocusGuard(namespace);
      },
      template: '<div></div>',
    }),
  );
};

const getFocusGuards = (namespace: string) =>
  document.querySelectorAll(`[data-${namespace}]`);

describe(useFocusGuard, () => {
  let component: ReturnType<typeof setupFocusGuard>;
  const namespace = 'test-guard';

  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(() => {
    component.unmount();
  });

  it('create focus guards when mounted', async () => {
    component = setupFocusGuard(namespace);

    const guards = getFocusGuards(namespace);
    expect(guards).toHaveLength(2);

    guards.forEach((guard) => {
      expect(guard.getAttribute('tabindex')).toBe('0');
      expect(guard.getAttribute('style')).toContain('opacity: 0');
    });
  });

  it('remove focus guards when unmounted', () => {
    component = setupFocusGuard(namespace);

    component.unmount();

    expect(getFocusGuards(namespace)).toHaveLength(0);
  });

  it('correctly manage multiple instances with the same namespace', () => {
    const wrapper1 = setupFocusGuard(namespace);
    const wrapper2 = setupFocusGuard(namespace);

    // Guards should not be duplicated
    expect(getFocusGuards(namespace)).toHaveLength(2);

    wrapper1.unmount();

    // Second instance still keeps the guards
    expect(getFocusGuards(namespace)).toHaveLength(2);

    wrapper2.unmount();

    // No guards left after all instances are unmounted
    expect(getFocusGuards(namespace)).toHaveLength(0);
  });
});

describe(acquireFocusGuard, () => {
  const namespace = 'acquire-guard';

  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('adds the guards until the last hold is released', () => {
    const first = acquireFocusGuard(namespace);
    const second = acquireFocusGuard(namespace);

    expect(getFocusGuards(namespace)).toHaveLength(2);

    first();
    first();
    expect(getFocusGuards(namespace)).toHaveLength(2);

    second();
    expect(getFocusGuards(namespace)).toHaveLength(0);
  });

  it('shares the count with useFocusGuard', () => {
    const release = acquireFocusGuard(namespace);
    const component = setupFocusGuard(namespace);

    release();
    expect(getFocusGuards(namespace)).toHaveLength(2);

    component.unmount();
    expect(getFocusGuards(namespace)).toHaveLength(0);
  });
});
