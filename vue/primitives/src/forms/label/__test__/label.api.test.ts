import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import { Label } from '..';

// VDOM-only API details. Behavior shared by every usage and both renderers is in label.spec.ts.

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

describe('label', () => {
  it('renders another element with as, keeping the mousedown guard', () => {
    const w = mount(Label, { props: { as: 'span' }, slots: { default: () => 'Caption' }, attachTo: document.body });
    mounted.push(w);
    expect(w.element.tagName).toBe('SPAN');
    const event = new MouseEvent('mousedown', { detail: 2, cancelable: true });
    w.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('a template ref reaches the element; a missing for target moves no focus', async () => {
    const label = ref<{ $el: HTMLElement }>();
    const w = mount(defineComponent({
      setup: () => () => [h(Label, { ref: label, for: 'missing' }, () => 'Name'), h('input', { id: 'name' })],
    }), { attachTo: document.body });
    mounted.push(w);
    expect(label.value!.$el.tagName).toBe('LABEL');
    label.value!.$el.click();
    expect(document.activeElement).toBe(document.body);
  });
});
