import { describe, expect, it } from 'vitest';
import { nextTick, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { accentInsensitiveContains } from '../composables/filter';
import { useCombobox } from '../composables/useCombobox';
import { useComboboxContent } from '../composables/useComboboxContent';
import {
  useComboboxAnchor,
  useComboboxCancel,
  useComboboxInput,
  useComboboxTrigger,
} from '../composables/useComboboxInput';
import {
  useComboboxEmpty,
  useComboboxGroup,
  useComboboxItem,
  useComboboxItemIndicator,
  useComboboxLabel,
  useComboboxSeparator,
} from '../composables/useComboboxItem';

describe('useCombobox (logic)', () => {
  it('computes SSR-accurate input displayText without DOM, filters accent-insensitively, and omits dangling aria-controls while closed', async () => {
    expect(accentInsensitiveContains('Crème brûlée', 'creme')).toBe(true);
    expect(accentInsensitiveContains('Café', 'CAFE')).toBe(true);
    expect(accentInsensitiveContains('Apple', 'xyz')).toBe(false);

    const h = runComposable(() => {
      const combobox = useCombobox({
        defaultValue: 'cafe',
        items: [
          { value: 'cafe', label: 'Café' },
          { value: 'apple', label: 'Apple' },
        ],
      });
      const anchor = useComboboxAnchor({ combobox });
      const input = useComboboxInput({ combobox });
      const trigger = useComboboxTrigger({ combobox });
      const cancel = useComboboxCancel({ combobox });
      return { combobox, anchor, input, trigger, cancel };
    });

    await nextTick();
    expect(h.result.combobox.open.value).toBe(false);
    expect(h.result.combobox.contentRendered.value).toBe(false);
    expect(h.result.input.value.value).toBe('Café');
    expect(h.result.input.parts.input.value).toMatchObject({
      role: 'combobox',
      type: 'text',
      value: 'Café',
      'aria-expanded': false,
      'data-state': 'closed',
    });
    expect(h.result.input.parts.input.value['aria-controls']).toBeUndefined();
    expect(h.result.trigger.parts.trigger.value['aria-controls']).toBeUndefined();

    // User typing switches input value to searchTerm; selecting in single mode closes and resets search.
    h.result.combobox.setSearchTerm('app', { reason: 'input', source: 'user' }, true);
    h.result.combobox.setOpen(true);
    await nextTick();
    expect(h.result.input.value.value).toBe('app');

    h.result.combobox.select('apple');
    await nextTick();
    expect(h.result.combobox.value.value).toBe('apple');
    expect(h.result.combobox.open.value).toBe(false);
    expect(h.result.input.value.value).toBe('Apple');

    h.stop();
  });

  it('supports multiple selection, object values with by comparator, resetModelValueOnClear, group hiding, and vetoable onBeforeChange', async () => {
    interface Tag { id: number; title: string }
    const model = ref<Tag[]>([{ id: 1, title: 'Café' }]);
    const veto = ref(false);

    const h = runComposable(() => {
      const combobox = useCombobox<Tag>({
        modelValue: model,
        multiple: true,
        by: 'id',
        resetModelValueOnClear: true,
        displayValue: val => (Array.isArray(val) ? val.map(v => v.title).join(', ') : (val?.title ?? '')),
        onBeforeChange: (_next, details) => {
          if (veto.value)
            details.cancel();
        },
      });
      const input = useComboboxInput({ combobox });
      const content = useComboboxContent({ combobox });
      const empty = useComboboxEmpty({ combobox });
      const grpDrinks = useComboboxGroup({ combobox });
      const lblDrinks = useComboboxLabel({ group: grpDrinks });
      const grpFood = useComboboxGroup({ combobox });
      const sep = useComboboxSeparator();

      const item1 = useComboboxItem({
        combobox,
        group: grpDrinks,
        value: { id: 1, title: 'Café' },
        textValue: 'Café',
      });
      const ind1 = useComboboxItemIndicator({ item: item1 });
      const item2 = useComboboxItem({
        combobox,
        group: grpFood,
        value: { id: 2, title: 'Bagel' },
        textValue: 'Bagel',
      });

      return { combobox, input, content, empty, grpDrinks, lblDrinks, grpFood, sep, item1, ind1, item2 };
    });

    await nextTick();
    expect(h.result.input.value.value).toBe('Café');
    expect(h.result.item1.selected.value).toBe(true);
    expect(h.result.ind1.rendered.value).toBe(true);
    expect(h.result.grpDrinks.parts.group.value['aria-labelledby']).toBe(h.result.lblDrinks.id.value);
    expect(h.result.grpFood.parts.group.value['aria-labelledby']).toBeUndefined();
    expect(h.result.sep.parts.separator.value['aria-hidden']).toBe('true');

    // Filter to 'cafe': Café matches, Bagel unmounts, grpFood hides.
    h.result.combobox.setOpen(true);
    h.result.combobox.setSearchTerm('cafe', { reason: 'input', source: 'user' }, true);
    await nextTick();
    expect(h.result.combobox.filteredCount.value).toBe(1);
    expect(h.result.combobox.announceText.value).toBe('1 result available.');
    expect(h.result.item1.visible.value).toBe(true);
    expect(h.result.item2.visible.value).toBe(false);
    expect(h.result.item2.rendered.value).toBe(false);
    expect(h.result.grpDrinks.visible.value).toBe(true);
    expect(h.result.grpFood.visible.value).toBe(false);
    expect(h.result.empty.rendered.value).toBe(false);

    // Veto blocks clear's model reset.
    veto.value = true;
    h.result.combobox.clear();
    expect(model.value).toHaveLength(1);

    veto.value = false;
    h.result.combobox.clear();
    await nextTick();
    expect(model.value).toEqual([]);
    expect(h.result.combobox.filteredCount.value).toBe(2);

    h.stop();
  });

  it('rejects empty-string ComboboxItem values and blocks open/select when disabled', () => {
    const h = runComposable(() => {
      const combobox = useCombobox({ disabled: true });
      expect(() => useComboboxItem({ combobox, value: '' })).toThrow(/empty string/i);
      return combobox;
    });

    expect(h.result.setOpen(true)).toBe(false);
    expect(h.result.select('apple')).toBe(false);
    h.stop();
  });
});
