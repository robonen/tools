import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { AccordionContent, AccordionHeader, AccordionItem, AccordionRoot, AccordionTrigger } from '..';

// VDOM-only API details. Behavior shared by every usage and both renderers is in accordion.spec.ts.

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

function mountAccordion(props: Record<string, unknown> = {}, onScope?: (scope: Record<string, unknown>) => void) {
  const root = ref<{ value: unknown; toggle: (value: string) => boolean }>();
  const item = ref<{ open: boolean; disabled: boolean }>();
  const found: string[] = [];
  const w = mount(defineComponent({
    setup: () => () => h(AccordionRoot, { ref: root, ...props }, {
      default: (scope: Record<string, unknown>) => {
        onScope?.(scope);
        return ['a', 'b'].map(value => h(AccordionItem, { key: value, value, ref: value === 'a' ? item : undefined }, () => [
          h(AccordionHeader, { as: 'h4' }, () => h(AccordionTrigger, null, () => `Section ${value}`)),
          h(AccordionContent, { onContentFound: () => found.push(value) }, () => `Body ${value}`),
        ]));
      },
    }),
  }), { attachTo: document.body });
  mounted.push(w);
  return { root, item, found };
}

describe('accordionRoot', () => {
  it('exposes the value and toggle; passes them to the slot', async () => {
    let scope: Record<string, unknown> = {};
    const { root, item } = mountAccordion({}, (s) => {
      scope = s;
    });
    expect(root.value!.toggle('a')).toBe(true);
    await nextTick();
    expect(root.value!.value).toBe('a');
    expect(scope.modelValue).toBe('a');
    expect(item.value!.open).toBe(true);
    expect(item.value!.disabled).toBe(false);
  });

  it('the header level comes from as', () => {
    mountAccordion();
    expect(document.querySelector('h4 > button')).not.toBeNull();
  });

  it('content reports find-in-page', async () => {
    const { found } = mountAccordion({ unmountOnHide: false });
    await nextTick();
    document.querySelectorAll('[role="region"]')[1]!.dispatchEvent(new Event('beforematch'));
    await nextTick();
    expect(found).toEqual(['b']);
  });

  it('forceMount keeps closed content rendered and hidden', async () => {
    const w = mount(defineComponent({
      setup: () => () => h(AccordionRoot, null, () => h(AccordionItem, { value: 'a' }, () => [
        h(AccordionTrigger, null, () => 'A'),
        h(AccordionContent, { forceMount: true }, () => 'Body'),
      ])),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    const region = document.querySelector<HTMLElement>('[role="region"]')!;
    expect(region.hidden).toBe(true);
  });
});
