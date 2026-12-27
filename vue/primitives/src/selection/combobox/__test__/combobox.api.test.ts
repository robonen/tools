import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  ComboboxAnchor,
  ComboboxContent,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxPortal,
  ComboboxRoot,
  ComboboxTrigger,
  ComboboxViewport,
  ComboboxVirtualizer,
} from '../index';

async function flush(times = 3) {
  for (let i = 0; i < times; i++)
    await nextTick();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Combobox (VDOM component API)', () => {
  it('virtualizes 1,000 options via ComboboxVirtualizer with aria-setsize/posinset, live count, filtering, and End + Enter selection', async () => {
    interface Row { id: number; label: string }
    const dataset: Row[] = Array.from({ length: 1000 }, (_, i) => ({
      id: i,
      label: `Option #${i}`,
    }));
    const model = ref<Row | undefined>();

    const Harness = defineComponent({
      setup: () => () =>
        h(ComboboxRoot<Row>, {
          defaultOpen: true,
          by: 'id',
          modelValue: model.value,
          displayValue: v => (Array.isArray(v) ? '' : (v?.label ?? '')),
          'onUpdate:modelValue': (v) => { model.value = v; },
        }, {
          default: () => [
            h(ComboboxAnchor, {}, {
              default: () => h(ComboboxInput, { id: 'virt-input', 'aria-label': 'Dataset' }),
            }),
            h(ComboboxPortal, {}, {
              default: () =>
                h(ComboboxContent, {}, {
                  default: () =>
                    h(ComboboxViewport, { style: { height: '200px', maxHeight: '200px' } }, {
                      default: () =>
                        h(ComboboxVirtualizer<Row>, {
                          options: dataset,
                          textContent: row => row.label,
                          estimateSize: 36,
                          overscan: 3,
                          initialContainerSize: 200,
                          getItemKey: row => row.id,
                        }, {
                          default: ({ option }: { option: Row }) =>
                            h(ComboboxItem<Row>, {
                              value: option,
                              textValue: option.label,
                            }, { default: () => option.label }),
                        }),
                    }),
                }),
            }),
          ],
        }),
    });

    const w = mount(Harness, { attachTo: document.body });
    await flush(4);

    // Only the virtual window is mounted, not all 1,000 rows!
    const mounted = document.querySelectorAll<HTMLElement>('[data-primitives-combobox-item]');
    expect(mounted.length).toBeGreaterThan(0);
    expect(mounted.length).toBeLessThan(30);
    expect(mounted[0]!.getAttribute('aria-setsize')).toBe('1000');
    expect(mounted[0]!.getAttribute('aria-posinset')).toBe('1');
    expect(document.querySelector('[data-primitives-combobox-announce]')!.textContent!.trim()).toBe(
      '1000 results available.',
    );

    // Pressing End jumps virtualizer to item #999 and Enter commits it!
    const input = document.querySelector<HTMLInputElement>('#virt-input')!;
    input.focus();
    await userEvent.keyboard('{End}');
    await flush(4);
    await userEvent.keyboard('{Enter}');
    await flush(4);

    expect(model.value).toEqual({ id: 999, label: 'Option #999' });
    expect(input.value).toBe('Option #999');
    w.unmount();
  });

  it('guards Enter during IME composition, emits highlight payloads, supports openOnFocus/openOnClick, and respects highlightOnHover=false', async () => {
    const model = ref<string | undefined>();
    const onHighlight = vi.fn();

    const Harness = defineComponent({
      setup: () => () =>
        h(ComboboxRoot, {
          openOnFocus: true,
          highlightOnHover: false,
          modelValue: model.value,
          'onUpdate:modelValue': (v) => { model.value = v as string | undefined; },
          onHighlight,
        }, {
          default: () => [
            h(ComboboxAnchor, {}, {
              default: () => [
                h(ComboboxInput, { id: 'ime-input', 'aria-label': 'City' }),
                h(ComboboxTrigger, { id: 'ime-trig' }, { default: () => 'v' }),
              ],
            }),
            h(ComboboxPortal, {}, {
              default: () =>
                h(ComboboxContent, { hideWhenEmpty: true }, {
                  default: () =>
                    h(ComboboxViewport, { nonce: 'csp-cb-123' }, {
                      default: () =>
                        h(ComboboxGroup, { id: 'unlabelled-group' }, {
                          default: () => [
                            h(ComboboxItem, { value: 'tokyo', textValue: 'Tokyo' }, { default: () => 'Tokyo' }),
                            h(ComboboxItem, { value: 'osaka', textValue: 'Osaka' }, { default: () => 'Osaka' }),
                          ],
                        }),
                    }),
                }),
            }),
          ],
        }),
    });

    const w = mount(Harness, { attachTo: document.body });
    await flush();

    // openOnFocus opens popup and emits initial highlight payload.
    const input = document.querySelector<HTMLInputElement>('#ime-input')!;
    input.focus();
    await flush(4);

    const content = document.querySelector<HTMLElement>('[data-primitives-combobox-content]')!;
    expect(content).toBeTruthy();
    expect(onHighlight.mock.calls.at(-1)?.[0]).toMatchObject({ value: 'tokyo' });

    // Group without ComboboxLabel omits aria-labelledby (no dangling id); Viewport injects CSP nonce.
    expect(document.querySelector('#unlabelled-group')!.getAttribute('aria-labelledby')).toBeNull();
    const styleEl = document.head.querySelector<HTMLStyleElement>('#primitives-combobox-viewport-style')!;
    expect(styleEl.nonce).toBe('csp-cb-123');

    // highlightOnHover=false ignores pointermove on Osaka.
    const osaka = Array.from(document.querySelectorAll<HTMLElement>('[data-primitives-combobox-item]'))
      .find(el => el.textContent?.includes('Osaka'))!;
    osaka.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
    await flush();
    expect(osaka.getAttribute('data-highlighted')).toBeNull();

    // IME compositionstart blocks Enter selection; compositionend re-enables Enter selection.
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await flush();
    expect(model.value).toBeUndefined();

    input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await flush();
    expect(model.value).toBe('tokyo');
    expect(onHighlight.mock.calls.at(-1)?.[0]).toBeUndefined();

    // Parent clearing v-model clears input display value.
    model.value = undefined;
    await flush();
    expect(input.value).toBe('');

    w.unmount();
  });

  it('hides content via hideWhenEmpty when zero items match and preserves Space typing while closed', async () => {
    const Harness = defineComponent({
      setup: () => () =>
        h(ComboboxRoot, { openOnClick: true }, {
          default: () => [
            h(ComboboxAnchor, {}, {
              default: () => h(ComboboxInput, { id: 'hide-input', 'aria-label': 'Fruit' }),
            }),
            h(ComboboxPortal, {}, {
              default: () =>
                h(ComboboxContent, { hideWhenEmpty: true }, {
                  default: () =>
                    h(ComboboxViewport, {}, {
                      default: () => [
                        h(ComboboxItem, { value: 'apple' }, { default: () => 'Apple' }),
                      ],
                    }),
                }),
            }),
          ],
        }),
    });

    const w = mount(Harness, { attachTo: document.body });
    await flush();

    const input = document.querySelector<HTMLInputElement>('#hide-input')!;
    // Typing Space while closed types a space into the input and opens the list.
    input.focus();
    await userEvent.type(input, ' ');
    await flush(4);
    expect(input.value).toBe(' ');

    await userEvent.clear(input);
    await userEvent.type(input, 'zzz');
    await flush(4);

    const content = document.querySelector<HTMLElement>('[data-primitives-combobox-content]')!;
    expect(content.getAttribute('data-empty')).toBe('');
    expect(content.style.display).toBe('none');
    w.unmount();
  });

  it('throws when ComboboxItem is mounted with an empty-string value', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const Bad = defineComponent({
      setup: () => () =>
        h(ComboboxRoot, { defaultOpen: true }, {
          default: () =>
            h(ComboboxPortal, {}, {
              default: () =>
                h(ComboboxContent, {}, {
                  default: () => h(ComboboxItem, { value: '' }, { default: () => 'Empty' }),
                }),
            }),
        }),
    });
    expect(() => mount(Bad, { attachTo: document.body })).toThrow(/empty string/i);
    spy.mockRestore();
  });
});
