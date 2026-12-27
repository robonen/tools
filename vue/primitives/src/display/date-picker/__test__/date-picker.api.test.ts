import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { mountFixture } from '../../../../test/kit/mount';
import {
  DatePickerContent,
  DatePickerField,
  DatePickerPortal,
  DatePickerRoot,
  DatePickerTrigger,
} from '../index';

describe('date-picker component API & edge cases', () => {
  it('supports editable plain DatePickerField localized input, custom valueFormat, inline :portal="false", explicit DatePickerPortal, and viewport collision flipping', async () => {
    const model = shallowRef<Date | undefined>();
    const customContainer = document.createElement('div');
    customContainer.id = 'dp-custom-portal';
    document.body.appendChild(customContainer);

    const App = defineComponent({
      setup() {
        return () => h('div', [
          // 1. Editable plain input in Russian locale + custom valueFormat + inline :portal="false"
          h(DatePickerRoot, {
            modelValue: model.value,
            'onUpdate:modelValue': (v: Date | undefined) => { model.value = v; },
            locale: 'ru',
            name: 'customFmt',
            valueFormat: (d: Date) => `D:${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`,
            defaultOpen: true,
          }, {
            default: () => [
              h(DatePickerField, {
                editable: true,
                placeholderText: 'ДД.ММ.ГГГГ',
                'aria-label': 'Дата',
              }),
              h(DatePickerContent, { portal: false }, {
                default: () => h('div', { 'data-inline-panel': '' }, 'Inline'),
              }),
            ],
          }),
          // 2. Explicit DatePickerPortal targeting custom container + bottom viewport collision flip
          h('div', { style: 'position: fixed; left: 0; bottom: 0;' }, [
            h(DatePickerRoot, { defaultOpen: true }, {
              default: () => [
                h(DatePickerTrigger, null, { default: () => 'Bottom trigger' }),
                h(DatePickerPortal, { to: '#dp-custom-portal' }, {
                  default: () => h(DatePickerContent, {
                    sideOffset: 4,
                    onOpenAutoFocus: (e: Event) => e.preventDefault(),
                  }, {
                    default: () => h('div', { 'data-flipped-panel': '', style: 'width: 240px; height: 200px;' }),
                  }),
                }),
              ],
            }),
          ]),
        ]);
      },
    });

    const { el, unmount } = await mountFixture(App);

    // Inline :portal="false" stays inside `el`
    expect(el.querySelector('[data-inline-panel]')).not.toBeNull();

    // Explicit DatePickerPortal renders inside #dp-custom-portal without double-teleporting to body
    expect(customContainer.querySelector('[data-flipped-panel]')).not.toBeNull();

    // Editable plain DatePickerField parses localized '05.06.2023' on blur and serializes via valueFormat
    const input = el.querySelector<HTMLInputElement>('[data-primitives-date-picker-field]')!;
    input.value = '05.06.2023';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new FocusEvent('blur'));
    await nextTick();

    expect(model.value?.getFullYear()).toBe(2023);
    expect(model.value?.getMonth()).toBe(5);
    expect(model.value?.getDate()).toBe(5);

    const hidden = el.querySelector<HTMLInputElement>('input[type="hidden"][name="customFmt"]')!;
    expect(hidden.value).toBe('D:2023/6/5');

    // Bottom-pinned content flips to data-side="top"
    await vi.waitFor(() => {
      const flipped = customContainer.querySelector<HTMLElement>('[data-primitives-date-picker-content]')!;
      expect(flipped.getAttribute('data-side')).toBe('top');
    });

    unmount();
    customContainer.remove();
  });
});
