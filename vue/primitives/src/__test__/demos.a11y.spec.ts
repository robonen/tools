import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { axeViolations } from '../../test/kit/a11y';
import { mountFixture, settle, unmountAll } from '../../test/kit/mount';
import ColorPickerDemo from '../color/color-picker/demo.vue';
import ColorSwatchDemo from '../color/color-swatch/demo.vue';
import ColorSwatchPickerDemo from '../color/color-swatch-picker/demo.vue';
import CarouselDemo from '../display/carousel/demo.vue';
import DateRangePickerDemo from '../display/date-range-picker/demo.vue';
import RangeCalendarDemo from '../display/range-calendar/demo.vue';
import DateFieldDemo from '../forms/date-field/demo.vue';
import DateRangeFieldDemo from '../forms/date-range-field/demo.vue';
import FieldDemo from '../forms/field/demo.vue';
import FileDropDemo from '../forms/file-drop/demo.vue';
import FormDemo from '../forms/form/demo.vue';
import RepeaterDemo from '../forms/repeater/demo.vue';
import SliderAreaDemo from '../forms/slider-area/demo.vue';
import TagGroupDemo from '../forms/tag-group/demo.vue';
import TimeRangeFieldDemo from '../forms/time-range-field/demo.vue';
import AutocompleteDemo from '../selection/autocomplete/demo.vue';
import SortableDemo from '../utilities/sortable/demo.vue';

async function mountDemo(component: Parameters<typeof mountFixture>[0]) {
  const mounted = await mountFixture(component);
  return { ...mounted, settle };
}

afterEach(unmountAll);

// Only demos that don't yet have their own `*.spec.ts` axe matrix (carousel, virtual-list, rating already have full specs).
const A11Y_DEMOS = [
  ['forms/date-field', DateFieldDemo],
  ['forms/time-range-field', TimeRangeFieldDemo],
  ['forms/date-range-field', DateRangeFieldDemo],
  ['display/range-calendar', RangeCalendarDemo],
  ['display/date-range-picker', DateRangePickerDemo],
  ['color/color-swatch', ColorSwatchDemo],
  ['color/color-swatch-picker', ColorSwatchPickerDemo],
  ['color/color-picker', ColorPickerDemo],
  ['forms/slider-area', SliderAreaDemo],
  ['forms/tag-group', TagGroupDemo],
  ['selection/autocomplete', AutocompleteDemo],
  ['forms/field', FieldDemo],
  ['forms/form', FormDemo],
  ['forms/repeater', RepeaterDemo],
  ['forms/file-drop', FileDropDemo],
  ['utilities/sortable', SortableDemo],
] as const;

describe(`Demos a11y (axe-core) & interaction validation [${__RENDERER__}]`, () => {
  for (const [name, Demo] of A11Y_DEMOS) {
    it(`${name}: passes axe-core with zero violations`, async () => {
      const { el } = await mountDemo(Demo);
      const violations = await axeViolations(el);
      expect(violations).toEqual([]);
    });
  }

  it('color-picker: opens positioned popper (not off-screen), passes axe open, closes on Escape and restores focus', async () => {
    const { el, settle } = await mountDemo(ColorPickerDemo);
    const trigger = el.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!;
    trigger.focus();
    await userEvent.click(trigger);
    await settle();

    const dialog = el.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog).toBeTruthy();
    const wrapper = dialog.parentElement as HTMLElement;
    expect(wrapper.style.transform).not.toContain('-200%');
    expect(await axeViolations(el)).toEqual([]);

    await userEvent.keyboard('{Escape}');
    await settle();
    expect(el.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('date-range-picker: opens positioned calendar dialog, navigates with arrow keys, passes axe open', async () => {
    const { el, settle } = await mountDemo(DateRangePickerDemo);
    const trigger = el.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!;
    await userEvent.click(trigger);
    await settle();

    const dialog = el.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog).toBeTruthy();
    const wrapper = dialog.parentElement as HTMLElement;
    expect(wrapper.style.transform).not.toContain('-200%');
    expect(await axeViolations(el)).toEqual([]);

    const day = dialog.querySelector<HTMLElement>('[data-date]:not([data-outside-view])')!;
    const firstIso = day.getAttribute('data-date');
    day.focus();
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(document.activeElement?.getAttribute('data-date')).not.toBe(firstIso);
  });

  it('autocomplete: clicking input keeps popup open, filters, creates custom value, passes axe open', async () => {
    const { el, settle } = await mountDemo(AutocompleteDemo);
    const input = el.querySelector<HTMLInputElement>('input[role="combobox"]')!;
    await userEvent.click(input);
    await settle();

    const listbox = el.querySelector<HTMLElement>('[role="listbox"]')!;
    expect(listbox).toBeTruthy();
    const wrapper = listbox.parentElement as HTMLElement;
    expect(wrapper.style.transform).not.toContain('-200%');
    expect(await axeViolations(el)).toEqual([]);

    await userEvent.type(input, 'Svelte');
    await settle();
    expect(el.querySelector('[role="listbox"]')).toBeTruthy();
    expect(await axeViolations(el)).toEqual([]);

    await userEvent.keyboard('{Enter}');
    await settle();
    expect(input.value).toBe('Svelte');
  });

  it('sortable: keyboard grab + ArrowDown reorders and preserves focus on moved item', async () => {
    const { el, settle } = await mountDemo(SortableDemo);
    const firstItem = el.querySelector<HTMLElement>('[data-sortable-item][data-index="0"]')!;
    const labelBefore = firstItem.textContent?.replace(/#\d+/, '').trim() ?? '';
    firstItem.focus();
    await userEvent.keyboard('{ }');
    await settle();
    expect(firstItem.getAttribute('aria-pressed')).toBe('true');

    await userEvent.keyboard('{ArrowDown}');
    await settle();
    const movedItem = el.querySelector<HTMLElement>('[data-sortable-item][data-index="1"]')!;
    expect(movedItem.textContent?.trim()).toContain(labelBefore);
    expect(document.activeElement).toBe(movedItem);

    await userEvent.keyboard('{ }');
    await settle();
    expect(movedItem.getAttribute('aria-pressed')).toBe('false');
  });

  it('form: invalid submit focuses the first invalid input (not wrapper div) and passes axe', async () => {
    const { el, settle } = await mountDemo(FormDemo);
    const submit = el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    await userEvent.click(submit);
    await settle();

    const active = document.activeElement as HTMLElement | null;
    expect(active?.tagName).toBe('INPUT');
    expect(active?.getAttribute('aria-invalid')).toBe('true');
    expect(await axeViolations(el)).toEqual([]);
  });

  it('carousel: controlled Jump #5000 scrolls the virtualized viewport', async () => {
    const { el, settle } = await mountDemo(CarouselDemo);
    const buttons = Array.from(el.querySelectorAll('button'));
    const jumpBtn = buttons.find(b => b.textContent?.includes('Jump #5000'))!;
    expect(jumpBtn).toBeTruthy();
    await userEvent.click(jumpBtn);
    await settle();

    const viewports = el.querySelectorAll<HTMLElement>('[data-carousel-viewport]');
    const virtualViewport = viewports[1]!;
    expect(virtualViewport.scrollLeft).toBeGreaterThan(500);
  });
});
