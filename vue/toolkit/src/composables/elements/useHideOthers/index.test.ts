import { afterEach, describe, expect, it } from 'vitest';
import { effectScope, nextTick, shallowRef } from 'vue';
import { useHideOthers } from '.';

function setup() {
  document.body.innerHTML = '<main id="main"></main><aside id="aside"></aside><div id="dialog"></div>';
  return {
    main: document.getElementById('main')!,
    aside: document.getElementById('aside')!,
    dialog: document.getElementById('dialog')!,
  };
}

describe(useHideOthers, () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('hides the siblings of the target and restores them when the target goes away', async () => {
    const { main, aside, dialog } = setup();
    const target = shallowRef<HTMLElement | null>(dialog);
    const scope = effectScope();
    scope.run(() => useHideOthers(target));
    await nextTick();

    expect(main.getAttribute('aria-hidden')).toBe('true');
    expect(aside.getAttribute('aria-hidden')).toBe('true');
    expect(dialog.hasAttribute('aria-hidden')).toBeFalsy();

    target.value = null;
    await nextTick();
    expect(main.hasAttribute('aria-hidden')).toBeFalsy();
    scope.stop();
  });

  it('restores the siblings when the scope is disposed', async () => {
    const { main, dialog } = setup();
    const scope = effectScope();
    scope.run(() => useHideOthers(() => dialog));
    await nextTick();
    expect(main.getAttribute('aria-hidden')).toBe('true');

    scope.stop();
    expect(main.hasAttribute('aria-hidden')).toBeFalsy();
  });

  it('keeps an attribute an author set before', async () => {
    const { main, dialog } = setup();
    main.setAttribute('aria-hidden', 'true');
    const scope = effectScope();
    scope.run(() => useHideOthers(() => dialog));
    await nextTick();
    scope.stop();
    expect(main.getAttribute('aria-hidden')).toBe('true');
  });
});
