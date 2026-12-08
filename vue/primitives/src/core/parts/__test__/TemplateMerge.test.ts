import { describe, expect, it } from 'vitest';
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { mount } from '@vue/test-utils';
import { definePart, useElement } from '../definePart';
import { TemplateMerge } from '../TemplateMerge';

function setup(slot: (props: Record<string, unknown>) => unknown) {
  const on = ref(false);
  const element = useElement<HTMLElement>();
  const part = definePart(() => ({
    role: 'switch',
    type: 'button',
    'aria-checked': on.value,
    'data-state': on.value ? 'checked' : 'unchecked',
    onClick: () => { on.value = !on.value; },
  }), element.setRef);
  const Comp = defineComponent(() => () => h(TemplateMerge, { part: part.value }, { default: () => slot(part.value) }));
  return { on, element, Comp };
}

describe('TemplateMerge', () => {
  it('merges the part onto the slotted element, element attributes win', async () => {
    const { on, element, Comp } = setup(() => h('button', { class: 'mine', 'data-state': 'custom' }, 'Go'));
    const wrapper = mount(Comp, { attachTo: document.body });
    const button = wrapper.get('button');
    expect(button.attributes()).toMatchObject({ role: 'switch', type: 'button', class: 'mine', 'data-state': 'custom' });
    expect(element.el.value).toBe(button.element);
    await button.trigger('click');
    expect(on.value).toBe(true);
    expect(button.attributes('aria-checked')).toBe('true');
    wrapper.unmount();
  });

  it('deduplicates the scoped-slot form, so a click toggles once', async () => {
    const { on, Comp } = setup(props => h('button', props, 'Go'));
    const wrapper = mount(Comp, { attachTo: document.body });
    await wrapper.get('button').trigger('click');
    expect(on.value).toBe(true);
    wrapper.unmount();
  });

  it('lets the element handler prevent the part handler', async () => {
    const { on, Comp } = setup(() => h('button', { onClick: (e: Event) => e.preventDefault() }, 'Go'));
    const wrapper = mount(Comp, { attachTo: document.body });
    await wrapper.get('button').trigger('click');
    await nextTick();
    expect(on.value).toBe(false);
    wrapper.unmount();
  });

  it('renders the merged attributes on the server', async () => {
    const { Comp } = setup(() => h('button', { class: 'mine' }, 'Go'));
    const html = await renderToString(createSSRApp(Comp));
    expect(html).toBe('<button role="switch" type="button" aria-checked="false" data-state="unchecked" class="mine">Go</button>');
  });

  it('renders text-only slot content as is', () => {
    const { Comp } = setup(() => 'just text');
    const wrapper = mount(Comp);
    expect(wrapper.text()).toBe('just text');
    wrapper.unmount();
  });
});
