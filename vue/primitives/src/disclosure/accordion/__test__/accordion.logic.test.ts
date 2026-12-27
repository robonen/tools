import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useAccordion } from '../composables/useAccordion';
import { useAccordionItem } from '../composables/useAccordionItem';

describe('useAccordion (logic)', () => {
  it('single: one open item; refuses closing unless collapsible', () => {
    const collapsible = ref(false);
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useAccordion({ collapsible, onChange }));
    expect(result.type.value).toBe('single');
    expect(result.setItemOpen('a', true)).toBe(true);
    expect(result.setItemOpen('b', true)).toBe(true);
    expect(result.value.value).toBe('b');
    expect(result.setItemOpen('b', false)).toBe(false);
    collapsible.value = true;
    expect(result.toggle('b')).toBe(true);
    expect(result.value.value).toBeUndefined();
    expect(onChange).toHaveBeenCalledTimes(3);
    stop();
  });

  it('multiple: explicit or from a list; adds and removes', () => {
    const { result, stop } = runComposable(() => useAccordion({ defaultValue: ['a'] }));
    expect(result.multiple.value).toBe(true);
    expect(result.collapsible.value).toBe(true);
    result.toggle('b');
    result.toggle('a');
    expect(result.value.value).toEqual(['b']);
    expect(result.setItemOpen('b', true)).toBe(false);
    stop();
  });

  it('follows and writes back a controlling ref; refuses changes while disabled', () => {
    const model = ref<string | string[] | undefined>('a');
    const disabled = ref(true);
    const { result, stop } = runComposable(() => useAccordion({ modelValue: model, disabled }));
    expect(result.toggle('b')).toBe(false);
    disabled.value = false;
    result.toggle('b');
    expect(model.value).toBe('b');
    model.value = 'c';
    expect(result.isOpen('c')).toBe(true);
    stop();
  });
});

describe('useAccordionItem (logic)', () => {
  it('opens through the accordion; locked while it cannot close; inherits unmountOnHide', () => {
    const { result: { accordion, a, b }, stop } = runComposable(() => {
      const accordion = useAccordion({ defaultValue: 'a', unmountOnHide: false });
      const a = useAccordionItem({ accordion, value: 'a' });
      const b = useAccordionItem({ accordion, value: 'b', unmountOnHide: true });
      return { accordion, a, b };
    });
    expect(a.open.value).toBe(true);
    expect(a.parts.trigger.value['aria-disabled']).toBe(true);
    expect(a.toggle()).toBe(false);
    expect(b.rendered.value).toBe(false);
    expect(b.toggle()).toBe(true);
    expect(accordion.value.value).toBe('b');
    expect(a.open.value).toBe(false);
    expect(a.rendered.value, 'kept for find-in-page').toBe(true);
    expect(b.parts.content.value).toMatchObject({ role: 'region', 'aria-labelledby': b.parts.trigger.value.id });
    stop();
  });

  it('a disabled item cannot change', () => {
    const { result: { item }, stop } = runComposable(() => {
      const accordion = useAccordion({ type: 'multiple' });
      return { item: useAccordionItem({ accordion, value: 'a', disabled: true }) };
    });
    expect(item.toggle()).toBe(false);
    expect(item.parts.trigger.value.disabled).toBe(true);
    stop();
  });
});
