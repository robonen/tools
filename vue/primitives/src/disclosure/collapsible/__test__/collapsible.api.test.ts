import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from '..';

// VDOM-only API details. Behavior shared by every usage and both renderers is in collapsible.spec.ts.

const mounted: Array<{ unmount: () => void }> = [];
const track = <T extends { unmount: () => void }>(wrapper: T) => {
  mounted.push(wrapper);
  return wrapper;
};

afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

describe('collapsible components', () => {
  it('exposes the open state and the root element', async () => {
    const root = shallowRef<{ open: boolean; element: HTMLElement }>();
    const w = track(mount(defineComponent({
      setup: () => () => h(CollapsibleRoot, { ref: root }, () => h(CollapsibleTrigger, () => 'Toggle')),
    }), { attachTo: document.body }));
    expect(root.value!.open).toBe(false);
    expect(root.value!.element).toBe(w.element);
    await w.get('button').trigger('click');
    expect(root.value!.open).toBe(true);
  });

  it('emits contentFound when find-in-page reveals the content', async () => {
    const w = track(mount(CollapsibleRoot, {
      props: { unmountOnHide: false },
      slots: { default: () => [h(CollapsibleTrigger, () => 'Toggle'), h(CollapsibleContent, () => 'Body')] },
      attachTo: document.body,
    }));
    w.get('[hidden="until-found"]').element.dispatchEvent(new Event('beforematch'));
    await nextTick();
    expect(w.findComponent(CollapsibleContent).emitted('contentFound')).toHaveLength(1);
    expect(w.emitted('update:open')).toEqual([[true]]);
  });

  it('keeps forced content rendered but hidden while closed', () => {
    const w = track(mount(CollapsibleRoot, {
      slots: { default: () => h(CollapsibleContent, { forceMount: true }, () => 'Body') },
      attachTo: document.body,
    }));
    const content = w.element.querySelector('div')!;
    expect(content.textContent).toBe('Body');
    expect(content.hidden).toBe(true);
  });

  it('passes open to every slot', async () => {
    const seen: unknown[] = [];
    track(mount(CollapsibleRoot, {
      props: { defaultOpen: true },
      slots: {
        default: (s: { open: boolean }) => {
          seen.push(s.open);
          return [h(CollapsibleTrigger, null, { default: (t: { open: boolean }) => String(t.open) })];
        },
      },
      attachTo: document.body,
    }));
    await nextTick();
    expect(seen[0]).toBe(true);
    expect(document.querySelector('button')!.textContent).toBe('true');
  });
});
